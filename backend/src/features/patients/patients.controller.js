import { AppError, asyncHandler } from "../../middleware/error_handler.js";
import {
  parseOptionalString,
  parsePositiveInt,
} from "../../utils/validation.js";

function requireNonEmpty(value, fieldName) {
  if (typeof value !== "string" || !value.trim()) {
    throw new AppError(400, `${fieldName} is required.`);
  }
  return value.trim();
}

const EMERGENCY_CONTACT_FIELDS = ["name", "relationship", "phone"];

function isBlankString(value) {
  return typeof value !== "string" || !value.trim();
}

function emergencyContactErrors(contact) {
  if (contact === undefined || contact === null) return {};
  if (typeof contact !== "object" || Array.isArray(contact)) {
    return {
      emergency_contact: ["Emergency contact must be an object or null."],
    };
  }
  const errors = {};
  for (const field of EMERGENCY_CONTACT_FIELDS) {
    if (isBlankString(contact[field])) {
      errors[`emergency_contact.${field}`] = [
        `Emergency contact ${field} is required.`,
      ];
    }
  }
  return errors;
}

function personalProfileErrors(body) {
  const errors = {};
  if (isBlankString(body?.name)) errors.name = ["Name is required."];
  if (isBlankString(body?.phone)) errors.phone = ["Phone is required."];
  return { ...errors, ...emergencyContactErrors(body?.emergency_contact) };
}

function parsePatientInput(body, { requireEmail }) {
  const name = requireNonEmpty(body?.name, "name");
  const phone = requireNonEmpty(body?.phone, "phone");
  const parseEmail = requireEmail ? requireNonEmpty : parseOptionalString;
  const email = parseEmail(body?.email, "email");

  return {
    name,
    phone,
    email,
    gender: body?.gender,
    dateOfBirth: body?.date_of_birth,
    address: parseOptionalString(body?.address),
    emergencyContact: body?.emergency_contact,
    firebaseUid: parseOptionalString(body?.firebase_uid),
  };
}

export function createPatientsController(service) {
  return {
    registerSelf: asyncHandler(async (req, res) => {
      const input = parsePatientInput(req.body, { requireEmail: false });
      const created = await service.registerSelf({
        claims: req.authClaims,
        input,
      });
      res.status(201).json(created);
    }),

    registerWalkIn: asyncHandler(async (req, res) => {
      const input = parsePatientInput(req.body, { requireEmail: true });
      const created = await service.registerWalkIn({ input });
      res.status(201).json(created);
    }),

    searchPatients: asyncHandler(async (req, res) => {
      const q = typeof req.query.q === "string" ? req.query.q : null;
      const gender =
        typeof req.query.gender === "string" ? req.query.gender : null;
      const patients = await service.searchPatients({ q, gender });
      res.json({ patients });
    }),

    getMyProfile: asyncHandler(async (req, res) => {
      const profile = await service.getMyProfile(req.user);
      res.json(profile);
    }),

    updateMyProfile: asyncHandler(async (req, res) => {
      const errors = personalProfileErrors(req.body);
      if (Object.keys(errors).length > 0) {
        throw new AppError(400, "Request validation failed.", errors);
      }
      const name = requireNonEmpty(req.body?.name, "name");
      const phone = requireNonEmpty(req.body?.phone, "phone");
      const updated = await service.updateMyProfile({
        user: req.user,
        input: {
          name,
          phone,
          gender: req.body?.gender,
          dateOfBirth: req.body?.date_of_birth,
          address:
            typeof req.body?.address === "string"
              ? req.body.address.trim() || null
              : null,
          emergencyContact: req.body?.emergency_contact,
        },
      });
      res.json(updated);
    }),

    getPatientById: asyncHandler(async (req, res) => {
      const patientId = parsePositiveInt(req.params.id, "id");
      const patient = await service.getPatientById({
        user: req.user,
        patientId,
      });
      res.json(patient);
    }),

    getMedicalSummary: asyncHandler(async (req, res) => {
      const patientId = parsePositiveInt(req.params.id, "id");
      const summary = await service.getMedicalSummary({
        user: req.user,
        patientId,
      });
      res.json(summary);
    }),
  };
}
