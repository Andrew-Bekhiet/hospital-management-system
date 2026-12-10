import { isPgError, PG_UNIQUE_VIOLATION } from "../../db/errors.js";
import { withTransaction } from "../../db/pool.js";
import { AppError } from "../../middleware/error_handler.js";
import {
  EMPLOYEE_ROLES,
  parseEmployeeCreate,
  parseEmployeeFilters,
  parseEmployeeUpdate,
  toEmployeeDto,
} from "./employees.helpers.js";

async function insertStaffWithNumber({ repo, roleCode, staff, client }) {
  const prefix = EMPLOYEE_ROLES[roleCode].prefix;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const sequence = (await repo.getNextStaffSequence(client)) + attempt;
    const staffId = await repo.tryInsertStaff(
      { ...staff, staffNumber: `${prefix}-${sequence}` },
      client,
    );
    if (staffId) return staffId;
  }
  throw new AppError(
    409,
    "Could not allocate a unique staff number; please retry.",
  );
}

function throwWriteError(error) {
  if (!isPgError(error, PG_UNIQUE_VIOLATION)) throw error;
  if (error.constraint === "users_email_key") {
    throw new AppError(409, "A user with this email already exists.");
  }
  if (error.constraint === "doctors_license_number_key") {
    throw new AppError(409, "license_number is already in use.");
  }
  if (error.constraint === "staff_staff_number_key") {
    throw new AppError(
      409,
      "Could not allocate a unique staff number; please retry.",
    );
  }
  throw error;
}

async function bestEffort(action, message) {
  try {
    await action();
  } catch (error) {
    console.error(`${message}: ${error?.code ?? error?.message ?? "unknown"}`);
  }
}

async function lockAccount(provider, current) {
  await bestEffort(
    () => provider.setAccountDisabled(current.firebase_uid, true),
    "Could not disable Firebase user",
  );
  await bestEffort(
    () => provider.revokeTokens(current.firebase_uid),
    "Could not revoke Firebase tokens",
  );
}

function assertSelfChangeAllowed(actor, current, data) {
  if (Number(current.id) !== actor.id) return;
  if (data.isActive === false) {
    throw new AppError(400, "You cannot deactivate your own account.");
  }
  if (data.roleCode && data.roleCode !== current.role) {
    throw new AppError(400, "You cannot change your own role.");
  }
}

export function createEmployeesService({ db, repo, provider }) {
  async function loadEmployee(userId) {
    const row = await repo.findEmployeeById(userId);
    if (!row) throw new AppError(404, "Employee not found.");
    return toEmployeeDto(row);
  }

  async function createEmployee(input) {
    const data = parseEmployeeCreate(input);
    const existing = await repo.findUserByEmail(data.email);
    if (existing) {
      throw new AppError(409, "A user with this email already exists.");
    }

    const role = await repo.findRoleByCode(data.roleCode);
    if (!role) {
      throw new AppError(500, "Role is not seeded in the database.");
    }
    if (data.departmentId) {
      const department = await repo.findDepartmentById(data.departmentId);
      if (!department || !department.is_active) {
        throw new AppError(
          400,
          "department_id does not reference an active department.",
        );
      }
    }

    const account = await provider.createAccount({
      email: data.email,
      password: data.password,
      name: data.name,
    });

    let userId;
    try {
      userId = await withTransaction(db, async (client) => {
        const newUserId = await repo.insertUser(
          {
            firebaseUid: account.uid,
            email: data.email,
            name: data.name,
            phone: data.phone,
            gender: data.gender,
            roleId: Number(role.id),
          },
          client,
        );
        const staffId = await insertStaffWithNumber({
          repo,
          roleCode: data.roleCode,
          staff: {
            userId: newUserId,
            departmentId: data.departmentId,
            jobTitle: data.jobTitle,
            hiredOn: data.hiredOn,
          },
          client,
        });
        if (data.roleCode === "doctor") {
          await repo.insertDoctor(
            {
              staffId,
              specialty: data.specialty,
              licenseNumber: data.licenseNumber,
            },
            client,
          );
        }
        return newUserId;
      });
    } catch (error) {
      await bestEffort(
        () => provider.deleteAccount(account.uid),
        "Could not remove orphaned Firebase user",
      );
      throwWriteError(error);
    }

    return loadEmployee(userId);
  }

  async function updateEmployee({ actor, employeeId, input }) {
    const data = parseEmployeeUpdate(input);
    const current = await repo.findEmployeeById(employeeId);
    if (!current) throw new AppError(404, "Employee not found.");
    assertSelfChangeAllowed(actor, current, data);

    const role =
      data.roleCode !== undefined
        ? await repo.findRoleByCode(data.roleCode)
        : null;
    if (data.roleCode !== undefined && !role) {
      throw new AppError(500, "Role is not seeded in the database.");
    }

    const needsDoctor = data.roleCode === "doctor" && !current.doctor_id;
    if (needsDoctor && !data.specialty) {
      throw new AppError(
        400,
        "specialty is required when assigning the doctor role.",
      );
    }

    await withTransaction(db, async (client) => {
      if (role) {
        await repo.setUserRole(employeeId, Number(role.id), client);
      }
      if (data.isActive !== undefined) {
        await repo.setUserActive(employeeId, data.isActive, client);
      }
      if (needsDoctor) {
        await repo.insertDoctor(
          {
            staffId: Number(current.staff_id),
            specialty: data.specialty,
            licenseNumber: data.licenseNumber ?? null,
          },
          client,
        );
      }
    });

    if (data.isActive === false) await lockAccount(provider, current);
    if (data.isActive === true) {
      await provider.setAccountDisabled(current.firebase_uid, false);
    }

    return loadEmployee(employeeId);
  }

  async function listEmployees(query) {
    const rows = await repo.listEmployees(parseEmployeeFilters(query));
    return { employees: rows.map(toEmployeeDto) };
  }

  return { createEmployee, updateEmployee, listEmployees };
}
