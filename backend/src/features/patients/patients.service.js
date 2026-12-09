import { randomUUID } from "node:crypto";
import { isPgError, PG_UNIQUE_VIOLATION } from "../../db/errors.js";
import { withTransaction } from "../../db/pool.js";
import { AppError } from "../../middleware/error_handler.js";
import { DEFAULT_TIMEZONE } from "../../utils/cairo_time.js";
import {
  normalizeEmergencyContact,
  toMedicalSummaryDto,
  toPatientPersonalDto,
  validateDateOfBirth,
  validateGender,
} from "./patients.helpers.js";

async function insertPatientWithNumber({ repo, userId, details }, client) {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const seq = (await repo.getNextPatientSequence(client)) + attempt;
    const patientNumber = `P-${seq}`;
    try {
      return await repo.insertPatient(
        { userId, patientNumber, ...details },
        client,
      );
    } catch (error) {
      if (
        isPgError(error, PG_UNIQUE_VIOLATION) &&
        error.constraint === "patients_patient_number_key" &&
        attempt < 2
      ) {
        continue;
      }
      throw error;
    }
  }
  throw new AppError(
    409,
    "Could not allocate unique patient ID; please retry.",
  );
}

function handleDuplicateUserError(error) {
  if (!isPgError(error, PG_UNIQUE_VIOLATION)) throw error;
  if (error.constraint === "users_email_key") {
    throw new AppError(409, "A user with this email already exists.");
  }
  if (error.constraint === "users_firebase_uid_key") {
    throw new AppError(409, "This account already has a registered profile.");
  }
  throw error;
}

export function createPatientsService({
  db,
  repo,
  timeZone = DEFAULT_TIMEZONE,
}) {
  async function createPatientRecord({ firebaseUid, input }) {
    const gender = validateGender(input.gender);
    const dateOfBirth = validateDateOfBirth(input.dateOfBirth, timeZone);
    const emergencyContact = normalizeEmergencyContact(input.emergencyContact);

    try {
      const patientId = await withTransaction(db, async (client) => {
        const existingUser = await repo.findUserByFirebaseUid(
          firebaseUid,
          client,
        );
        if (existingUser) {
          throw new AppError(
            409,
            "This account already has a registered profile.",
          );
        }
        const roleId = await repo.findRoleIdByCode("patient", client);
        if (!roleId) {
          throw new AppError(
            500,
            "Patient role is not seeded in the database.",
          );
        }
        const userId = await repo.insertUser(
          {
            firebaseUid,
            email: input.email.toLowerCase(),
            name: input.name,
            phone: input.phone,
            gender,
            roleId,
          },
          client,
        );
        return insertPatientWithNumber(
          {
            repo,
            userId,
            details: {
              dateOfBirth,
              address: input.address ?? null,
              emergencyContact,
            },
          },
          client,
        );
      });

      const created = await repo.findById(patientId);
      return toPatientPersonalDto(created);
    } catch (error) {
      handleDuplicateUserError(error);
    }
  }

  return {
    async registerSelf({ claims, input }) {
      const email = claims.email ?? input.email;
      if (!email) {
        throw new AppError(400, "email is required.");
      }
      return createPatientRecord({
        firebaseUid: claims.uid,
        input: { ...input, email },
      });
    },

    async registerWalkIn({ input }) {
      const firebaseUid = input.firebaseUid ?? `walkin-${randomUUID()}`;
      return createPatientRecord({ firebaseUid, input });
    },

    async searchPatients({ q, gender }) {
      const normalizedGender = gender ? validateGender(gender) : null;
      const rows = await repo.searchPatients({
        q: q ? q.trim() : null,
        gender: normalizedGender,
      });
      return rows.map(toPatientPersonalDto);
    },

    async getMyProfile(user) {
      if (!user.patientId) {
        throw new AppError(403, "Authenticated user has no patient profile.");
      }
      const row = await repo.findById(user.patientId);
      if (!row) throw new AppError(404, "Patient not found.");
      return toPatientPersonalDto(row);
    },

    async getPatientById({ user, patientId }) {
      const isStaffReader = user.permissions.has("patients.read");
      const isSelf =
        user.permissions.has("patients.read_own") &&
        user.patientId === patientId;
      if (!isStaffReader && !isSelf) {
        throw new AppError(403, "You can only view your own patient profile.");
      }
      const row = await repo.findById(patientId);
      if (!row || !row.is_active) throw new AppError(404, "Patient not found.");
      return toPatientPersonalDto(row);
    },

    async updateMyProfile({ user, input }) {
      if (!user.patientId) {
        throw new AppError(403, "Authenticated user has no patient profile.");
      }
      const current = await repo.findById(user.patientId);
      if (!current) throw new AppError(404, "Patient not found.");

      const fields = {
        name: input.name,
        phone: input.phone,
        gender:
          input.gender !== undefined ? validateGender(input.gender) : null,
        dateOfBirth:
          input.dateOfBirth !== undefined
            ? validateDateOfBirth(input.dateOfBirth, timeZone)
            : null,
        address: input.address ?? null,
        emergencyContact: normalizeEmergencyContact(input.emergencyContact),
      };

      await withTransaction(db, async (client) => {
        await repo.updatePersonalProfile(
          {
            patientId: user.patientId,
            userId: Number(current.user_id),
            fields,
          },
          client,
        );
      });

      const updated = await repo.findById(user.patientId);
      return toPatientPersonalDto(updated);
    },

    async getMedicalSummary({ user, patientId }) {
      const isDoctor = user.permissions.has("encounters.read");
      const isSelf =
        user.permissions.has("encounters.read_own") &&
        user.patientId === patientId;
      if (!isDoctor && !isSelf) {
        throw new AppError(
          403,
          "You do not have permission to access medical information.",
        );
      }

      const patient = await repo.findById(patientId);
      if (!patient || !patient.is_active) {
        throw new AppError(404, "Patient not found.");
      }

      const [encounters, prescriptions, labOrders] = await Promise.all([
        repo.listEncountersForPatient(patientId),
        repo.listPrescriptionsForPatient(patientId),
        repo.listLabOrdersForPatient(patientId),
      ]);

      return toMedicalSummaryDto({
        patient,
        encounters,
        prescriptions,
        labOrders,
        includeUnreleased: isDoctor,
      });
    },
  };
}
