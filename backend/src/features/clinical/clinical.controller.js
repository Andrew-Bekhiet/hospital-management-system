import { asyncHandler } from "../../middleware/error_handler.js";
import {
  parseOptionalPositiveInt,
  parsePositiveInt,
} from "../../utils/validation.js";

function sendPdf(res, { buffer, fileName }) {
  res
    .type("application/pdf")
    .attachment(fileName)
    .set("Cache-Control", "private, no-store")
    .send(buffer);
}

export function createClinicalController(service) {
  return {
    listMyEncounters: asyncHandler(async (req, res) => {
      res.json(await service.listMyEncounters(req.user));
    }),

    listMyPrescriptions: asyncHandler(async (req, res) => {
      res.json(await service.listMyPrescriptions(req.user));
    }),

    listMyLabOrders: asyncHandler(async (req, res) => {
      res.json(await service.listMyLabOrders(req.user));
    }),

    createEncounter: asyncHandler(async (req, res) => {
      const encounter = await service.createEncounter({
        user: req.user,
        patientId: parsePositiveInt(req.body?.patient_id, "patient_id"),
        appointmentId: parseOptionalPositiveInt(
          req.body?.appointment_id,
          "appointment_id",
        ),
        visitDate: req.body?.visit_date,
        file: req.file,
      });
      res.status(201).json(encounter);
    }),

    getEncounterRecord: asyncHandler(async (req, res) => {
      const file = await service.getEncounterRecord({
        user: req.user,
        encounterId: parsePositiveInt(req.params.id, "id"),
      });
      sendPdf(res, file);
    }),

    createPrescription: asyncHandler(async (req, res) => {
      const prescription = await service.createPrescription({
        user: req.user,
        encounterId: parsePositiveInt(req.params.id, "id"),
        prescribedOn: req.body?.prescribed_on,
        items: req.body?.items,
      });
      res.status(201).json(prescription);
    }),

    listLabTests: asyncHandler(async (_req, res) => {
      const labTests = await service.listLabTests();
      res.json({ lab_tests: labTests });
    }),

    createLabOrder: asyncHandler(async (req, res) => {
      const order = await service.createLabOrder({
        user: req.user,
        encounterId: parsePositiveInt(req.params.id, "id"),
        labTestId: parsePositiveInt(req.body?.lab_test_id, "lab_test_id"),
      });
      res.status(201).json(order);
    }),

    listLabOrders: asyncHandler(async (req, res) => {
      const orders = await service.listLabOrders({
        user: req.user,
        status: typeof req.query.status === "string" ? req.query.status : null,
      });
      res.json({ lab_orders: orders });
    }),

    updateLabOrderStatus: asyncHandler(async (req, res) => {
      const order = await service.updateLabOrderStatus({
        orderId: parsePositiveInt(req.params.id, "id"),
        status: req.body?.status,
      });
      res.json(order);
    }),

    uploadLabResult: asyncHandler(async (req, res) => {
      const result = await service.uploadLabResult({
        user: req.user,
        orderId: parsePositiveInt(req.params.id, "id"),
        file: req.file,
      });
      res.status(201).json(result);
    }),

    releaseLabOrder: asyncHandler(async (req, res) => {
      const result = await service.releaseLabOrder({
        user: req.user,
        orderId: parsePositiveInt(req.params.id, "id"),
      });
      res.json(result);
    }),

    getLabResult: asyncHandler(async (req, res) => {
      const file = await service.getLabResult({
        user: req.user,
        orderId: parsePositiveInt(req.params.id, "id"),
      });
      sendPdf(res, file);
    }),
  };
}
