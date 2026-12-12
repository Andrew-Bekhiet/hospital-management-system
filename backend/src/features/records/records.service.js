import { AppError } from "../../middleware/error_handler.js";
import {
  renderEncounterRecordPdf,
  renderLabResultPdf,
} from "./records.documents.js";

// Same rule as GET /patients/{id}/medical: a doctor reads any patient's
// records, a patient reads only their own.
function authorizeRecordAccess(user, patientId) {
  const isDoctor = user.permissions.has("encounters.read");
  const isOwner =
    user.permissions.has("encounters.read_own") &&
    user.patientId === Number(patientId);
  if (!isDoctor && !isOwner) {
    throw new AppError(
      403,
      "You do not have permission to access medical information.",
    );
  }
  return { isDoctor };
}

export function createRecordsService({ repo }) {
  return {
    async getEncounterRecord({ user, encounterId }) {
      const row = await repo.findEncounterRecord(encounterId);
      if (!row) throw new AppError(404, "Encounter not found.");
      authorizeRecordAccess(user, row.patient_id);
      if (!row.record_file_name) {
        throw new AppError(404, "No record uploaded.");
      }
      return {
        fileName: row.record_file_name,
        content: renderEncounterRecordPdf(row),
      };
    },

    async getLabResult({ user, labOrderId }) {
      const row = await repo.findLabResultDocument(labOrderId);
      if (!row) throw new AppError(404, "Lab order not found.");
      const { isDoctor } = authorizeRecordAccess(user, row.patient_id);
      if (!row.result_id) throw new AppError(404, "No result uploaded.");
      if (!isDoctor && !row.released_on) {
        throw new AppError(404, "Lab result has not been released yet.");
      }
      return {
        fileName: row.result_file_name,
        content: renderLabResultPdf(row),
      };
    },
  };
}
