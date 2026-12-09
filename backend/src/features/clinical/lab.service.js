import { randomUUID } from "node:crypto";
import { withTransaction } from "../../db/pool.js";
import { AppError } from "../../middleware/error_handler.js";
import {
  assertDoctorOwnsEncounter,
  mapUniqueViolation,
  parsePdf,
  requireDoctorProfile,
  requireStorage,
  toLabOrderDto,
  uploadAndPersist,
} from "./clinical.helpers.js";

const LAB_ORDER_STATUSES = new Set([
  "pending",
  "in_progress",
  "ready_for_review",
  "released",
]);

export function createLabService({
  db,
  repo,
  patientsRepo,
  storage,
  timeZone,
}) {
  return {
    async listMyLabOrders(user) {
      if (!user.patientId) {
        throw new AppError(403, "Authenticated user has no patient profile.");
      }
      const rows = await patientsRepo.listLabOrdersForPatient(user.patientId);
      return rows.map((row) => toLabOrderDto(row, timeZone));
    },

    async listLabTests() {
      const rows = await repo.listLabTests();
      return rows.map((row) => ({
        id: Number(row.id),
        code: row.code,
        name: row.name,
      }));
    },

    async createLabOrder({ user, encounterId, labTestId }) {
      requireDoctorProfile(user);
      const id = await withTransaction(db, async (client) => {
        const encounter = await repo.findEncounterById(encounterId, client);
        if (!encounter) throw new AppError(404, "Encounter not found.");
        assertDoctorOwnsEncounter(user, encounter);
        const test = await repo.findLabTestById(labTestId, client);
        if (!test || !test.is_active) {
          throw new AppError(404, "Active lab test not found.");
        }
        return repo.insertLabOrder({ encounterId, labTestId }, client);
      });
      const order = await repo.findLabOrderById(id);
      if (!order)
        throw new AppError(500, "Created lab order could not be loaded.");
      return toLabOrderDto(order, timeZone);
    },

    async listLabOrders({ user, status }) {
      if (status && !LAB_ORDER_STATUSES.has(status)) {
        throw new AppError(400, "Invalid lab order status.");
      }
      const doctorId = user.permissions.has("encounters.read")
        ? requireDoctorProfile(user)
        : null;
      const rows = await repo.listLabOrders({ status, doctorId });
      return rows.map((row) => toLabOrderDto(row, timeZone));
    },

    async updateLabOrderStatus({ orderId, status }) {
      if (!["in_progress", "ready_for_review"].includes(status)) {
        throw new AppError(
          400,
          "Lab technicians can set only in_progress or ready_for_review.",
        );
      }
      return withTransaction(db, async (client) => {
        const order = await repo.findLabOrderById(orderId, client, {
          forUpdate: true,
        });
        if (!order) throw new AppError(404, "Lab order not found.");
        const validTransition =
          (order.status === "pending" && status === "in_progress") ||
          (order.status === "in_progress" &&
            status === "ready_for_review" &&
            order.result_id);
        if (!validTransition) {
          throw new AppError(409, "Invalid lab order status transition.");
        }
        await repo.updateLabOrderStatus({ id: orderId, status }, client);
        return { id: orderId, status };
      });
    },

    async uploadLabResult({ user, orderId, file }) {
      const pdf = parsePdf(file);
      const current = await repo.findLabOrderById(orderId);
      if (!current) throw new AppError(404, "Lab order not found.");
      if (current.status !== "in_progress" || current.result_id) {
        throw new AppError(
          409,
          "A result can be uploaded only once while the order is in progress.",
        );
      }
      const key = `lab-results/${orderId}/${randomUUID()}.pdf`;
      try {
        return await uploadAndPersist(requireStorage(storage), key, pdf, () =>
          withTransaction(db, async (client) => {
            const order = await repo.findLabOrderById(orderId, client, {
              forUpdate: true,
            });
            if (!order) throw new AppError(404, "Lab order not found.");
            if (order.status !== "in_progress" || order.result_id) {
              throw new AppError(
                409,
                "A result can be uploaded only once while the order is in progress.",
              );
            }
            const result = await repo.insertLabResult(
              {
                labOrderId: orderId,
                userId: user.id,
                fileName: pdf.fileName,
                storageKey: key,
              },
              client,
            );
            return {
              lab_order_id: orderId,
              uploaded_at: result.uploaded_at,
              status: order.status,
            };
          }),
        );
      } catch (error) {
        mapUniqueViolation(
          error,
          "lab_results_lab_order_id_key",
          "A result has already been uploaded for this lab order.",
        );
      }
    },

    async releaseLabOrder({ user, orderId }) {
      const doctorId = requireDoctorProfile(user);
      return withTransaction(db, async (client) => {
        const order = await repo.findLabOrderById(orderId, client, {
          forUpdate: true,
        });
        if (!order) throw new AppError(404, "Lab order not found.");
        if (order.status !== "ready_for_review" || !order.result_id) {
          throw new AppError(
            409,
            "Only a result ready for review can be released.",
          );
        }
        const released = await repo.releaseLabResult(
          { labOrderId: orderId, doctorId },
          client,
        );
        if (!released) {
          throw new AppError(409, "Lab result has already been released.");
        }
        await repo.updateLabOrderStatus(
          { id: orderId, status: "released" },
          client,
        );
        return {
          lab_order_id: orderId,
          status: "released",
          released_at: released.released_at,
        };
      });
    },

    async getLabResult({ user, orderId }) {
      const order = await repo.findLabResultByOrderId(orderId);
      if (!order || !order.result_id) {
        throw new AppError(404, "Lab result not found.");
      }
      const isPatient = user.permissions.has("lab_results.read_own");
      const canReadAll = user.permissions.has("lab_results.read");
      const canReadOwn =
        isPatient && Number(user.patientId) === Number(order.patient_id);
      if (!canReadAll && !canReadOwn) {
        throw new AppError(403, "You cannot access this lab result.");
      }
      if (isPatient && !order.released_at) {
        throw new AppError(404, "Lab result not found.");
      }
      const buffer = await requireStorage(storage).download(
        order.result_storage_key,
      );
      return { buffer, fileName: order.result_file_name };
    },
  };
}
