import { isPgError, PG_UNIQUE_VIOLATION } from "../../db/errors.js";
import { AppError } from "../../middleware/error_handler.js";
import {
  DEFAULT_TIMEZONE,
  getLocalDateParts,
  parseIsoDate,
  todayInTimezone,
} from "../../utils/cairo_time.js";

export function requireStorage(storage) {
  if (!storage) {
    throw new AppError(503, "File storage is not configured.");
  }
  return storage;
}

export function parsePdf(file) {
  if (
    !file ||
    !Buffer.isBuffer(file.buffer) ||
    file.mimetype !== "application/pdf" ||
    file.buffer.subarray(0, 5).toString("ascii") !== "%PDF-"
  ) {
    throw new AppError(400, "file must contain a valid PDF document.");
  }

  const providedName = file.originalname
    ?.split(/[\\/]/)
    .pop()
    ?.split("")
    .filter((character) => {
      const code = character.charCodeAt(0);
      return code >= 32 && code !== 127;
    })
    .join("")
    .slice(0, 255);
  return {
    buffer: file.buffer,
    fileName: providedName || "document.pdf",
  };
}

export function validateClinicalDate(
  value,
  fieldName,
  timeZone,
  { allowFuture = false } = {},
) {
  parseIsoDate(value);
  if (!allowFuture && value > todayInTimezone(timeZone)) {
    throw new AppError(400, `${fieldName} cannot be in the future.`);
  }
  return value;
}

export function requireDoctorProfile(user) {
  if (!user.doctorId) {
    throw new AppError(403, "Authenticated user has no doctor profile.");
  }
  return Number(user.doctorId);
}

export function assertDoctorOwnsEncounter(user, encounter) {
  const doctorId = requireDoctorProfile(user);
  if (Number(encounter.doctor_id) !== doctorId) {
    throw new AppError(403, "This action is limited to your own encounters.");
  }
}

export function mapUniqueViolation(error, constraint, message) {
  if (
    isPgError(error, PG_UNIQUE_VIOLATION) &&
    error.constraint === constraint
  ) {
    throw new AppError(409, message);
  }
  throw error;
}

export async function uploadAndPersist(storage, key, file, persist) {
  await storage.upload({ key, buffer: file.buffer });
  try {
    return await persist();
  } catch (error) {
    try {
      await storage.delete(key);
    } catch (cleanupError) {
      console.error("Could not remove an orphaned Firebase Storage file.", {
        key,
        error: cleanupError,
      });
    }
    throw error;
  }
}

export function toEncounterDto(row) {
  return {
    id: Number(row.id),
    patient_id: Number(row.patient_id),
    visit_date: row.visit_date,
    doctor: { id: Number(row.doctor_id), name: row.doctor_name },
    record_file_name: row.record_file_name,
  };
}

export function toLabOrderDto(row, timeZone = DEFAULT_TIMEZONE) {
  return {
    id: Number(row.id),
    test_name: row.test_name,
    ordered_on:
      row.ordered_on ??
      getLocalDateParts(new Date(row.ordered_at), timeZone).dateString,
    status: row.status,
    doctor: { id: Number(row.doctor_id), name: row.doctor_name },
    result: row.released_at
      ? {
          released_on:
            row.released_on ??
            getLocalDateParts(new Date(row.released_at), timeZone).dateString,
          file_name: row.result_file_name,
        }
      : null,
  };
}

export function validatePrescriptionItems(items) {
  if (!Array.isArray(items) || items.length === 0) {
    throw new AppError(400, "items must contain at least one medication.");
  }
  return items.map((item, index) => {
    const medication =
      typeof item?.medication === "string" ? item.medication.trim() : "";
    const dosage = typeof item?.dosage === "string" ? item.dosage.trim() : "";
    const instructions =
      typeof item?.instructions === "string" ? item.instructions.trim() : "";
    if (!medication || !dosage || !instructions) {
      throw new AppError(
        400,
        `items[${index}] requires medication, dosage, and instructions.`,
      );
    }
    return { medication, dosage, instructions };
  });
}
