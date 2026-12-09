import { AppError, asyncHandler } from "../../middleware/error_handler.js";
import { todayInTimezone } from "../../utils/cairo_time.js";
import {
  parseOptionalPositiveInt,
  parsePositiveInt,
} from "../../utils/validation.js";

function requireTime(value, fieldName) {
  if (typeof value !== "string" || !value.trim()) {
    throw new AppError(400, `${fieldName} is required.`);
  }
  return value.trim();
}

export function createDoctorsController(service) {
  return {
    listDoctors: asyncHandler(async (req, res) => {
      const departmentId = parseOptionalPositiveInt(
        req.query.department_id,
        "department_id",
      );
      const specialty =
        typeof req.query.specialty === "string"
          ? req.query.specialty.trim() || null
          : null;
      const gender =
        typeof req.query.gender === "string" ? req.query.gender.trim() : null;
      const q = typeof req.query.q === "string" ? req.query.q.trim() : null;

      const doctors = await service.listDoctors({
        departmentId,
        specialty,
        gender,
        q,
      });
      res.json({ doctors });
    }),

    getDoctorById: asyncHandler(async (req, res) => {
      const doctorId = parsePositiveInt(req.params.id, "id");
      const doctor = await service.getDoctorById(doctorId);
      res.json(doctor);
    }),

    getDoctorSchedule: asyncHandler(async (req, res) => {
      const doctorId = parsePositiveInt(req.params.id, "id");
      const schedule = await service.getDoctorSchedule(doctorId);
      res.json(schedule);
    }),

    addDoctorSchedule: asyncHandler(async (req, res) => {
      const doctorId = parsePositiveInt(req.params.id, "id");
      const created = await service.addDoctorSchedule({
        doctorId,
        input: {
          dayOfWeek: req.body?.day_of_week,
          startTime: requireTime(req.body?.start_time, "start_time"),
          endTime: requireTime(req.body?.end_time, "end_time"),
          slotMinutes: req.body?.slot_minutes,
          validFrom:
            typeof req.body?.valid_from === "string" && req.body.valid_from.trim()
              ? req.body.valid_from.trim()
              : todayInTimezone(),
          validTo:
            typeof req.body?.valid_to === "string" && req.body.valid_to.trim()
              ? req.body.valid_to.trim()
              : null,
        },
      });
      res.status(201).json(created);
    }),

    removeDoctorSchedule: asyncHandler(async (req, res) => {
      const doctorId = parsePositiveInt(req.params.id, "id");
      const scheduleId = parsePositiveInt(req.params.scheduleId, "scheduleId");
      await service.removeDoctorSchedule({ doctorId, scheduleId });
      res.status(204).send();
    }),
  };
}
