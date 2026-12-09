import { AppError, asyncHandler } from "../../middleware/error_handler.js";
import { parseIsoDate } from "../../utils/cairo_time.js";
import {
  parseOptionalPositiveInt,
  parsePositiveInt,
} from "../../utils/validation.js";

export function createQueueController(service) {
  return {
    checkIn: asyncHandler(async (req, res) => {
      const appointmentId = parseOptionalPositiveInt(
        req.params.id ?? req.body?.appointment_id,
        "appointment_id",
      );
      const patientId = parseOptionalPositiveInt(
        req.body?.patient_id,
        "patient_id",
      );
      const doctorId = parseOptionalPositiveInt(
        req.body?.doctor_id,
        "doctor_id",
      );

      const entry = await service.checkIn({
        appointmentId,
        patientId,
        doctorId,
      });
      res.status(201).json(entry);
    }),

    getMyQueueTicket: asyncHandler(async (req, res) => {
      const ticket = await service.getMyQueueTicket(req.user);
      if (!ticket) {
        res.status(204).send();
        return;
      }
      res.json(ticket);
    }),

    listQueue: asyncHandler(async (req, res) => {
      const dateStr = req.query.date ?? null;
      if (dateStr) parseIsoDate(dateStr);
      const doctorId = parseOptionalPositiveInt(
        req.query.doctor_id,
        "doctor_id",
      );
      const patientId = parseOptionalPositiveInt(
        req.query.patient_id,
        "patient_id",
      );
      const status =
        typeof req.query.status === "string" ? req.query.status : null;

      const result = await service.listQueue({
        user: req.user,
        dateStr,
        doctorId,
        patientId,
        status,
      });
      res.json(result);
    }),

    updateQueueStatus: asyncHandler(async (req, res) => {
      const entryId = parsePositiveInt(req.params.id, "id");
      const nextStatus = req.body?.status;
      if (typeof nextStatus !== "string" || !nextStatus.trim()) {
        throw new AppError(400, "status is required.");
      }

      const updated = await service.updateQueueStatus({
        entryId,
        nextStatus: nextStatus.trim(),
      });
      res.json(updated);
    }),
  };
}
