import { isPgError, PG_EXCLUSION_VIOLATION } from "../../db/errors.js";
import { AppError } from "../../middleware/error_handler.js";
import { deriveAppointmentStatus } from "./status_mapper.js";

export function toAppointmentDto(row) {
  return {
    id: Number(row.id),
    patient_id: Number(row.patient_id),
    doctor: {
      id: Number(row.doctor_id),
      name: row.doctor_name,
      specialty: row.doctor_specialty,
      department: row.department_name ?? null,
    },
    patient: {
      id: Number(row.patient_id),
      name: row.patient_name,
      patient_number: row.patient_number,
    },
    starts_at: new Date(row.starts_at).toISOString(),
    ends_at: new Date(row.ends_at).toISOString(),
    status: deriveAppointmentStatus(row.db_status, row.queue_status),
    reason: row.reason ?? null,
    queue_number: row.queue_number ? Number(row.queue_number) : null,
    queue_status: row.queue_status ?? null,
  };
}

export function resolveBookPatientId(user, requestedPatientId) {
  if (user.role === "patient") {
    if (!user.patientId) {
      throw new AppError(403, "Authenticated user has no patient profile.");
    }
    return user.patientId;
  }
  if (!requestedPatientId) {
    throw new AppError(
      400,
      "patient_id is required when booking for a patient.",
    );
  }
  return requestedPatientId;
}

export function assertAppointmentAccess(user, appointment, anyPerm, ownPerm) {
  if (user.permissions.has(anyPerm)) return;
  if (!user.permissions.has(ownPerm)) {
    throw new AppError(
      403,
      "You do not have permission to access this appointment.",
    );
  }
  const isOwnPatient =
    user.patientId && Number(appointment.patient_id) === user.patientId;
  const isOwnDoctor =
    user.doctorId && Number(appointment.doctor_id) === user.doctorId;
  if (!isOwnPatient && !isOwnDoctor) {
    throw new AppError(403, "You can only access your own appointments.");
  }
}

export function resolveScopeFilters(user, query) {
  if (user.permissions.has("appointments.read_all")) {
    return {
      doctorId: query.doctorId ?? null,
      patientId: query.patientId ?? null,
    };
  }
  if (user.role === "doctor" && user.doctorId) {
    return { doctorId: user.doctorId, patientId: query.patientId ?? null };
  }
  if (user.role === "patient" && user.patientId) {
    return { doctorId: query.doctorId ?? null, patientId: user.patientId };
  }
  throw new AppError(403, "You do not have permission to list appointments.");
}

export async function runWithConflictMapping(fn) {
  try {
    return await fn();
  } catch (error) {
    if (isPgError(error, PG_EXCLUSION_VIOLATION)) {
      throw new AppError(
        409,
        "This slot was just booked. Please choose another time.",
      );
    }
    throw error;
  }
}
