import { AppError, asyncHandler } from "../../middleware/error_handler.js";
import { parseIsoDate, todayInTimezone } from "../../utils/cairo_time.js";
import {
  parseIsoTimestamp,
  parseOptionalPositiveInt,
  parsePositiveInt,
} from "../../utils/validation.js";

function parseView(value) {
  const view = value ?? "daily";
  if (view !== "daily" && view !== "weekly") {
    throw new AppError(400, "view must be 'daily' or 'weekly'.");
  }
  return view;
}

export function createAppointmentsController(service) {
  return {
    getAvailableSlots: asyncHandler(async (req, res) => {
      const doctorId = parsePositiveInt(req.params.doctorId, "doctorId");
      const dateStr = req.query.date ?? todayInTimezone();
      parseIsoDate(dateStr);
      const data = await service.getAvailableSlots({ doctorId, dateStr });
      res.json(data);
    }),

    bookAppointment: asyncHandler(async (req, res) => {
      const doctorId = parsePositiveInt(req.body?.doctor_id, "doctor_id");
      const patientId = parseOptionalPositiveInt(
        req.body?.patient_id,
        "patient_id",
      );
      const startsAt = parseIsoTimestamp(req.body?.starts_at, "starts_at");
      const reason =
        typeof req.body?.reason === "string"
          ? req.body.reason.trim() || null
          : null;

      const created = await service.bookAppointment({
        user: req.user,
        doctorId,
        patientId,
        startsAt,
        reason,
      });
      res.status(201).json(created);
    }),

    getUpcomingForPatient: asyncHandler(async (req, res) => {
      const appointments = await service.getUpcomingForPatient(req.user);
      res.json(appointments);
    }),

    listSchedule: asyncHandler(async (req, res) => {
      const view = parseView(req.query.view);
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

      const result = await service.listSchedule({
        user: req.user,
        view,
        dateStr,
        doctorId,
        patientId,
        status,
      });
      res.json(result);
    }),

    rescheduleAppointment: asyncHandler(async (req, res) => {
      const appointmentId = parsePositiveInt(req.params.id, "id");
      const startsAt = parseIsoTimestamp(req.body?.starts_at, "starts_at");
      const updated = await service.rescheduleAppointment({
        user: req.user,
        appointmentId,
        startsAt,
      });
      res.json(updated);
    }),

    cancelAppointment: asyncHandler(async (req, res) => {
      const appointmentId = parsePositiveInt(req.params.id, "id");
      await service.cancelAppointment({ user: req.user, appointmentId });
      res.status(204).send();
    }),

    updateStatus: asyncHandler(async (req, res) => {
      const appointmentId = parsePositiveInt(req.params.id, "id");
      const targetStatus = req.body?.status;
      if (typeof targetStatus !== "string" || !targetStatus.trim()) {
        throw new AppError(400, "status is required.");
      }
      const updated = await service.updateStatus({
        user: req.user,
        appointmentId,
        targetStatus: targetStatus.trim(),
      });
      res.json(updated);
    }),
  };
}
