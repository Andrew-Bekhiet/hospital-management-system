import assert from "node:assert/strict";
import test from "node:test";
import { createEmployeesService } from "../src/features/employees/employees.service.js";
import { createFakeAuthProvider } from "./helpers/auth_fakes.js";
import {
  createEmployeeRow,
  createFakeEmployeesRepo,
} from "./helpers/employee_fakes.js";

function createService(state = {}) {
  const { repo, calls } = createFakeEmployeesRepo(state);
  const { provider, calls: providerCalls } = createFakeAuthProvider();
  return {
    service: createEmployeesService({ db: {}, repo, provider }),
    calls,
    providerCalls,
  };
}

const admin = { id: 1, role: "administrator" };

test("deactivating an employee flips users.is_active, disables Firebase and revokes tokens", async () => {
  const { service, calls, providerCalls } = createService();

  const employee = await service.updateEmployee({
    actor: admin,
    employeeId: 101,
    input: { is_active: false },
  });

  assert.deepEqual(calls.active, { id: 101, isActive: false });
  assert.deepEqual(providerCalls.disabled, [
    { uid: "uid-101", disabled: true },
  ]);
  assert.deepEqual(providerCalls.revoked, ["uid-101"]);
  assert.equal(employee.is_active, false);
});

test("reactivating an employee enables the Firebase account", async () => {
  const { service, providerCalls } = createService({
    employee: createEmployeeRow({ is_active: false }),
  });

  await service.updateEmployee({
    actor: admin,
    employeeId: 101,
    input: { is_active: true },
  });

  assert.deepEqual(providerCalls.disabled, [
    { uid: "uid-101", disabled: false },
  ]);
  assert.deepEqual(providerCalls.revoked, []);
});

test("role assignment updates users.role_id", async () => {
  const { service, calls } = createService();

  await service.updateEmployee({
    actor: admin,
    employeeId: 101,
    input: { role_code: "lab_technician" },
  });

  assert.equal(calls.role.roleId, 3);
});

test("an administrator cannot deactivate their own account", async () => {
  const { service, providerCalls } = createService({
    employee: createEmployeeRow({ id: 1, role: "administrator" }),
  });

  await assert.rejects(
    () =>
      service.updateEmployee({
        actor: admin,
        employeeId: 1,
        input: { is_active: false },
      }),
    (error) => error.status === 400,
  );
  assert.deepEqual(providerCalls.disabled, []);
});

test("an administrator cannot change their own role", async () => {
  const { service } = createService({
    employee: createEmployeeRow({ id: 1, role: "administrator" }),
  });

  await assert.rejects(
    () =>
      service.updateEmployee({
        actor: admin,
        employeeId: 1,
        input: { role_code: "receptionist" },
      }),
    (error) => error.status === 400,
  );
});

test("assigning the doctor role requires a specialty", async () => {
  const { service } = createService();

  await assert.rejects(
    () =>
      service.updateEmployee({
        actor: admin,
        employeeId: 101,
        input: { role_code: "doctor" },
      }),
    (error) => error.status === 400 && /specialty/.test(error.message),
  );
});

test("assigning the doctor role creates the doctor profile", async () => {
  const { service, calls } = createService();

  const employee = await service.updateEmployee({
    actor: admin,
    employeeId: 101,
    input: {
      role_code: "doctor",
      specialty: "Cardiology",
      license_number: "LIC-9",
    },
  });

  assert.equal(calls.doctor.specialty, "Cardiology");
  assert.equal(calls.doctor.staffId, 55);
  assert.equal(employee.role, "doctor");
});

test("an update without is_active or role_code is rejected", async () => {
  const { service } = createService();

  await assert.rejects(
    () =>
      service.updateEmployee({
        actor: admin,
        employeeId: 101,
        input: { job_title: "Nurse" },
      }),
    (error) => error.status === 400,
  );
});
