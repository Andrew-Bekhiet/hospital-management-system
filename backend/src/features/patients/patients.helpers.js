import { AppError } from "../../middleware/error_handler.js";
import { parseIsoDate, todayInTimezone } from "../../utils/cairo_time.js";

export const VALID_GENDERS = new Set(["female", "male", "other", "unknown"]);

export function validateGender(gender) {
  if (gender === undefined || gender === null || gender === "") {
    return null;
  }
  if (!VALID_GENDERS.has(gender)) {
    throw new AppError(
      400,
      "gender must be one of: female, male, other, unknown.",
    );
  }
  return gender;
}

export function validateDateOfBirth(dob, timeZone) {
  if (dob === undefined || dob === null || dob === "") {
    return null;
  }
  parseIsoDate(dob);
  const today = todayInTimezone(timeZone);
  if (dob > today) {
    throw new AppError(400, "date_of_birth cannot be in the future.");
  }
  return dob;
}

export function normalizeEmergencyContact(contact) {
  if (contact === undefined || contact === null) {
    return { name: null, relationship: null, phone: null };
  }
  if (typeof contact !== "object") {
    throw new AppError(400, "emergency_contact must be an object or null.");
  }
  const name = typeof contact.name === "string" ? contact.name.trim() : "";
  const relationship =
    typeof contact.relationship === "string" ? contact.relationship.trim() : "";
  const phone = typeof contact.phone === "string" ? contact.phone.trim() : "";

  if (!name || !relationship || !phone) {
    throw new AppError(
      400,
      "emergency_contact requires name, relationship, and phone.",
    );
  }
  return { name, relationship, phone };
}

export function toPatientPersonalDto(row) {
  const hasContact =
    row.emergency_contact_name &&
    row.emergency_contact_relationship &&
    row.emergency_contact_phone;

  return {
    id: Number(row.id),
    patient_number: row.patient_number,
    name: row.name,
    email: row.email,
    phone: row.phone,
    gender: row.gender ?? null,
    date_of_birth: row.date_of_birth ?? null,
    address: row.address ?? null,
    emergency_contact: hasContact
      ? {
          name: row.emergency_contact_name,
          relationship: row.emergency_contact_relationship,
          phone: row.emergency_contact_phone,
        }
      : null,
  };
}

export function toMedicalSummaryDto({
  patient,
  encounters,
  prescriptions,
  labOrders,
  includeUnreleased,
}) {
  return {
    patient_id: Number(patient.id),
    patient_number: patient.patient_number,
    encounters: encounters.map((e) => ({
      id: Number(e.id),
      visit_date: e.visit_date,
      doctor: { id: Number(e.doctor_id), name: e.doctor_name },
      record_file_name: e.record_file_name ?? null,
    })),
    prescriptions: prescriptions.map((p) => ({
      id: Number(p.id),
      prescribed_on: p.prescribed_on,
      doctor: { id: Number(p.doctor_id), name: p.doctor_name },
      items: p.items,
    })),
    lab_orders: labOrders.map((lo) => ({
      id: Number(lo.id),
      test_name: lo.test_name,
      ordered_on: lo.ordered_on,
      status: lo.status,
      doctor: { id: Number(lo.doctor_id), name: lo.doctor_name },
      result:
        lo.released_at || (includeUnreleased && lo.result_file_name)
          ? {
              released_on: lo.released_on ?? null,
              file_name: lo.result_file_name,
            }
          : null,
    })),
  };
}
