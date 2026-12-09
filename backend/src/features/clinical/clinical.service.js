import { randomUUID } from "node:crypto";
import { withTransaction } from "../../db/pool.js";
import { AppError } from "../../middleware/error_handler.js";
import { DEFAULT_TIMEZONE, todayInTimezone } from "../../utils/cairo_time.js";
import {
  assertDoctorOwnsEncounter,
  mapUniqueViolation,
  parsePdf,
  requireDoctorProfile,
  requireStorage,
  toEncounterDto,
  uploadAndPersist,
  validateClinicalDate,
  validatePrescriptionItems,
} from "./clinical.helpers.js";

export function createClinicalService({
  db,
  repo,
  patientsRepo,
  storage,
  timeZone = DEFAULT_TIMEZONE,
}) {
  return {
    async listMyEncounters(user) {
      if (!user.patientId) {
        throw new AppError(403, "Authenticated user has no patient profile.");
      }
      const rows = await patientsRepo.listEncountersForPatient(user.patientId);
      return rows.map(toEncounterDto);
    },

    async listMyPrescriptions(user) {
      if (!user.patientId) {
        throw new AppError(403, "Authenticated user has no patient profile.");
      }
      const rows = await patientsRepo.listPrescriptionsForPatient(
        user.patientId,
      );
      return rows.map((row) => ({
        id: Number(row.id),
        prescribed_on: row.prescribed_on,
        doctor: { id: Number(row.doctor_id), name: row.doctor_name },
        items: row.items,
      }));
    },

    async createEncounter({ user, patientId, appointmentId, visitDate, file }) {
      const doctorId = requireDoctorProfile(user);
      const validatedDate = validateClinicalDate(
        visitDate,
        "visit_date",
        timeZone,
      );
      const patient = await patientsRepo.findById(patientId);
      if (!patient || !patient.is_active) {
        throw new AppError(404, "Patient not found.");
      }
      if (appointmentId) {
        const appointment = await repo.findAppointmentById(appointmentId);
        if (
          !appointment ||
          Number(appointment.patient_id) !== patientId ||
          Number(appointment.doctor_id) !== doctorId
        ) {
          throw new AppError(
            409,
            "The appointment must belong to this patient and doctor.",
          );
        }
      }

      const pdf = parsePdf(file);
      const key = `encounters/${patientId}/${randomUUID()}.pdf`;
      try {
        return await uploadAndPersist(requireStorage(storage), key, pdf, () =>
          withTransaction(db, async (client) => {
            const id = await repo.insertEncounter(
              {
                patientId,
                doctorId,
                appointmentId,
                visitDate: validatedDate,
                fileName: pdf.fileName,
                storageKey: key,
              },
              client,
            );
            const encounter = await repo.findEncounterById(id, client);
            return toEncounterDto(encounter);
          }),
        );
      } catch (error) {
        mapUniqueViolation(
          error,
          "encounters_appointment_id_key",
          "An encounter already exists for this appointment.",
        );
      }
    },

    async getEncounterRecord({ user, encounterId }) {
      const encounter = await repo.findEncounterRecordById(encounterId);
      if (!encounter || !encounter.record_storage_key) {
        throw new AppError(404, "Encounter record not found.");
      }
      const canReadAll = user.permissions.has("encounters.read");
      const canReadOwn =
        user.permissions.has("encounters.read_own") &&
        Number(user.patientId) === Number(encounter.patient_id);
      if (!canReadAll && !canReadOwn) {
        throw new AppError(403, "You cannot access this encounter record.");
      }
      const buffer = await requireStorage(storage).download(
        encounter.record_storage_key,
      );
      return { buffer, fileName: encounter.record_file_name };
    },

    async createPrescription({ user, encounterId, prescribedOn, items }) {
      const normalizedItems = validatePrescriptionItems(items);
      const date = validateClinicalDate(
        prescribedOn ?? todayInTimezone(timeZone),
        "prescribed_on",
        timeZone,
      );
      const created = await withTransaction(db, async (client) => {
        const encounter = await repo.findEncounterById(encounterId, client);
        if (!encounter) throw new AppError(404, "Encounter not found.");
        assertDoctorOwnsEncounter(user, encounter);
        const id = await repo.insertPrescription(
          { encounterId, prescribedOn: date },
          client,
        );
        await repo.insertPrescriptionItems(id, normalizedItems, client);
        return {
          id,
          doctorId: Number(encounter.doctor_id),
          doctorName: encounter.doctor_name,
        };
      });
      return {
        id: created.id,
        encounter_id: encounterId,
        prescribed_on: date,
        doctor: { id: created.doctorId, name: created.doctorName },
        items: normalizedItems,
      };
    },
  };
}
