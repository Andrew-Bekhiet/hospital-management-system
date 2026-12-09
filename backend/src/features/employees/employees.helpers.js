import { AppError } from "../../middleware/error_handler.js";
import {
  normalizeEmail,
  optionalIsoDate,
  optionalText,
  requirePassword,
  requireText,
} from "../../utils/people_input.js";
import { parseOptionalPositiveInt } from "../../utils/validation.js";
import { validateGender } from "../patients/patients.helpers.js";

export const EMPLOYEE_ROLES = {
  doctor: { prefix: "D", label: "Doctor" },
  receptionist: { prefix: "R", label: "Receptionist" },
  administrator: { prefix: "A", label: "Administrator" },
  lab_technician: { prefix: "L", label: "Lab Technician" },
};

const EMPLOYEE_ROLE_CODES = Object.keys(EMPLOYEE_ROLES);

export function parseEmployeeRole(value) {
  const code = requireText(value, "role_code", { maxLength: 40 }).toLowerCase();
  if (!EMPLOYEE_ROLES[code]) {
    throw new AppError(
      400,
      `role_code must be one of: ${EMPLOYEE_ROLE_CODES.join(", ")}.`,
    );
  }
  return code;
}

function parseDoctorFields(body, roleCode) {
  const data = body ?? {};
  const hasDoctorFields =
    data.specialty !== undefined || data.license_number !== undefined;
  if (roleCode !== "doctor") {
    if (hasDoctorFields) {
      throw new AppError(
        400,
        "specialty and license_number are only valid for doctors.",
      );
    }
    return { specialty: null, licenseNumber: null };
  }
  return {
    specialty: requireText(data.specialty, "specialty", { maxLength: 120 }),
    licenseNumber: optionalText(data.license_number, "license_number", {
      maxLength: 80,
    }),
  };
}

export function parseEmployeeCreate(body) {
  const data = body ?? {};
  const roleCode = parseEmployeeRole(data.role_code);
  const doctor = parseDoctorFields(data, roleCode);
  return {
    roleCode,
    name: requireText(data.name, "name"),
    email: normalizeEmail(data.email),
    phone: requireText(data.phone, "phone", { maxLength: 40 }),
    password: requirePassword(data.password),
    gender: validateGender(data.gender),
    departmentId: parseOptionalPositiveInt(data.department_id, "department_id"),
    jobTitle:
      optionalText(data.job_title, "job_title", { maxLength: 120 }) ??
      EMPLOYEE_ROLES[roleCode].label,
    hiredOn: optionalIsoDate(data.hired_on, "hired_on"),
    ...doctor,
  };
}

export function parseEmployeeUpdate(body) {
  const data = body ?? {};
  const hasActive = data.is_active !== undefined;
  const hasRole = data.role_code !== undefined;
  if (!hasActive && !hasRole) {
    throw new AppError(400, "Provide is_active or role_code.");
  }

  const update = {};
  if (hasActive) {
    if (typeof data.is_active !== "boolean") {
      throw new AppError(400, "is_active must be a boolean.");
    }
    update.isActive = data.is_active;
  }
  if (hasRole) update.roleCode = parseEmployeeRole(data.role_code);
  if (data.specialty !== undefined) {
    update.specialty = optionalText(data.specialty, "specialty", {
      maxLength: 120,
    });
  }
  if (data.license_number !== undefined) {
    update.licenseNumber = optionalText(data.license_number, "license_number", {
      maxLength: 80,
    });
  }
  return update;
}

export function parseEmployeeFilters(query) {
  const data = query ?? {};
  let isActive = null;
  if (data.is_active === "true") isActive = true;
  else if (data.is_active === "false") isActive = false;
  else if (data.is_active !== undefined && data.is_active !== "") {
    throw new AppError(400, "is_active must be true or false.");
  }

  return {
    role:
      data.role === undefined || data.role === ""
        ? null
        : parseEmployeeRole(data.role),
    isActive,
    q: optionalText(data.q, "q", { maxLength: 120 }),
  };
}

export function toEmployeeDto(row) {
  const isDoctor = row.role === "doctor";
  return {
    id: Number(row.id),
    name: row.full_name,
    email: row.email,
    phone: row.phone,
    gender: row.gender ?? null,
    role: row.role,
    is_active: row.is_active,
    staff: {
      id: Number(row.staff_id),
      staff_number: row.staff_number,
      job_title: row.job_title ?? null,
      hired_on: row.hired_on ?? null,
      department: row.department_id
        ? {
            id: Number(row.department_id),
            code: row.department_code,
            name: row.department_name,
          }
        : null,
    },
    doctor:
      isDoctor && row.doctor_id
        ? {
            id: Number(row.doctor_id),
            specialty: row.specialty,
            license_number: row.license_number ?? null,
          }
        : null,
  };
}
