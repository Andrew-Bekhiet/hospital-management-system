import { isPgError, PG_UNIQUE_VIOLATION } from "../../db/errors.js";
import { AppError } from "../../middleware/error_handler.js";
import {
  DEFAULT_TIMEZONE,
  parseIsoDate,
  parseTimeString,
} from "../../utils/cairo_time.js";
import { validateGender } from "../patients/patients.helpers.js";

const DAY_NAMES = [
  "",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

function toScheduleDto(row) {
  const day = Number(row.day_of_week);
  return {
    id: Number(row.id),
    day_of_week: day,
    day_name: DAY_NAMES[day],
    start_time: row.start_time.slice(0, 5),
    end_time: row.end_time.slice(0, 5),
    slot_minutes: Number(row.slot_minutes),
    valid_from: row.valid_from,
    valid_to: row.valid_to ?? null,
    is_active: Boolean(row.is_active),
  };
}

function toDoctorDto(row, schedules) {
  const mappedSchedules = schedules.map(toScheduleDto);
  const workingDays = [
    ...new Set(mappedSchedules.map((s) => s.day_of_week)),
  ].sort((a, b) => a - b);

  return {
    id: Number(row.id),
    name: row.name,
    email: row.email,
    phone: row.phone,
    gender: row.gender ?? null,
    specialty: row.specialty,
    license_number: row.license_number ?? null,
    department: row.department_id
      ? {
          id: Number(row.department_id),
          code: row.department_code,
          name: row.department_name,
        }
      : null,
    working_days: workingDays,
    schedules: mappedSchedules,
  };
}

function toMinutes(timeStr) {
  const { hour, minute } = parseTimeString(timeStr);
  return hour * 60 + minute;
}

function schedulesOverlap(a, b) {
  if (Number(a.day_of_week) !== Number(b.dayOfWeek)) return false;
  const datesOverlap =
    (!a.valid_to || b.validFrom <= a.valid_to) &&
    (!b.validTo || a.valid_from <= b.validTo);
  if (!datesOverlap) return false;

  return (
    toMinutes(a.start_time) < toMinutes(b.endTime) &&
    toMinutes(a.end_time) > toMinutes(b.startTime)
  );
}

function validateScheduleInput(input) {
  const dayOfWeek = Number(input.dayOfWeek);
  if (!Number.isInteger(dayOfWeek) || dayOfWeek < 1 || dayOfWeek > 7) {
    throw new AppError(400, "day_of_week must be an integer between 1 and 7.");
  }
  const slotMinutes = Number(input.slotMinutes);
  if (!Number.isInteger(slotMinutes) || slotMinutes < 5 || slotMinutes > 240) {
    throw new AppError(400, "slot_minutes must be between 5 and 240.");
  }
  if (toMinutes(input.endTime) <= toMinutes(input.startTime)) {
    throw new AppError(400, "end_time must be after start_time.");
  }
  parseIsoDate(input.validFrom);
  if (input.validTo) {
    parseIsoDate(input.validTo);
    if (input.validTo < input.validFrom) {
      throw new AppError(400, "valid_to cannot be before valid_from.");
    }
  }
  return { ...input, dayOfWeek, slotMinutes };
}

export function createDoctorsService({ repo, timeZone = DEFAULT_TIMEZONE }) {
  return {
    async listDoctors({ departmentId, specialty, gender, q }) {
      const normalizedGender = gender ? validateGender(gender) : null;
      const doctors = await repo.listDoctors({
        departmentId,
        specialty,
        gender: normalizedGender,
        q,
      });
      const schedules = await repo.listSchedulesForDoctors(
        doctors.map((d) => Number(d.id)),
      );

      return doctors.map((doctor) =>
        toDoctorDto(
          doctor,
          schedules.filter((s) => Number(s.doctor_id) === Number(doctor.id)),
        ),
      );
    },

    async getDoctorById(doctorId) {
      const doctor = await repo.findDoctorById(doctorId);
      if (!doctor || !doctor.is_active) {
        throw new AppError(404, "Doctor not found.");
      }
      const schedules = await repo.listSchedulesForDoctor(doctorId);
      return toDoctorDto(doctor, schedules);
    },

    async getDoctorSchedule(doctorId) {
      const doctor = await repo.findDoctorById(doctorId);
      if (!doctor || !doctor.is_active) {
        throw new AppError(404, "Doctor not found.");
      }
      const schedules = await repo.listSchedulesForDoctor(doctorId);
      const dto = toDoctorDto(doctor, schedules);
      return {
        doctor_id: dto.id,
        doctor_name: dto.name,
        specialty: dto.specialty,
        department: dto.department,
        timezone: timeZone,
        working_days: dto.working_days,
        schedules: dto.schedules,
      };
    },

    async addDoctorSchedule({ doctorId, input }) {
      const doctor = await repo.findDoctorById(doctorId);
      if (!doctor || !doctor.is_active) {
        throw new AppError(404, "Doctor not found.");
      }

      const validated = validateScheduleInput(input);
      const existing = await repo.listSchedulesForDoctor(doctorId);
      if (existing.some((item) => schedulesOverlap(item, validated))) {
        throw new AppError(
          409,
          "Schedule overlaps with an existing active schedule window.",
        );
      }

      try {
        const created = await repo.insertSchedule({ doctorId, ...validated });
        return toScheduleDto(created);
      } catch (error) {
        if (isPgError(error, PG_UNIQUE_VIOLATION)) {
          throw new AppError(
            409,
            "An active schedule with this day and start time already exists.",
          );
        }
        throw error;
      }
    },

    async removeDoctorSchedule({ doctorId, scheduleId }) {
      const deactivated = await repo.deactivateSchedule({
        doctorId,
        scheduleId,
      });
      if (!deactivated) {
        throw new AppError(404, "Active schedule not found.");
      }
    },
  };
}
