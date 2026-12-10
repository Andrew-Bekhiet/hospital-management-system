import assert from "node:assert/strict";
import test from "node:test";
import { createEmployeesService } from "../src/features/employees/employees.service.js";
import { createFakeAuthProvider } from "./helpers/auth_fakes.js";
import { createFakeEmployeesRepo } from "./helpers/employee_fakes.js";

function createService(state = {}) {
  const { repo, calls } = createFakeEmployeesRepo(state);
  const { provider, calls: providerCalls } = createFakeAuthProvider();
  return {
    service: createEmployeesService({ db: {}, repo, provider }),
    calls,
    providerCalls,
  };
}

function receptionistInput(overrides = {}) {
  return {
    name: "Nour Employee",
    email: "nour@example.com",
    phone: "+20 100 000 0050",
    password: "long-enough",
    role_code: "receptionist",
    ...overrides,
  };
}

test("administrator creates a receptionist account and staff profile", async () => {
  const { service, calls, providerCalls } = createService();

  const employee = await service.createEmployee(receptionistInput());

  assert.equal(employee.role, "receptionist");
  assert.equal(employee.staff.staff_number, "R-1007");
  assert.equal(calls.user.email, "nour@example.com");
  assert.equal(calls.user.roleId, 3);
  assert.equal(calls.staff.staffNumber, "R-1007");
  assert.equal(calls.doctor, null);
  assert.equal(providerCalls.createAccount.length, 1);
});

test("administrator creates a doctor with a doctor profile", async () => {
  const { service, calls } = createService();

  const employee = await service.createEmployee(
    receptionistInput({
      email: "doctor@example.com",
      role_code: "doctor",
      specialty: "Cardiology",
      license_number: "LIC-77",
    }),
  );

  assert.equal(employee.role, "doctor");
  assert.equal(employee.doctor.specialty, "Cardiology");
  assert.equal(calls.doctor.licenseNumber, "LIC-77");
  assert.equal(calls.staff.staffNumber, "D-1007");
});

test("a doctor account requires a specialty", async () => {
  const { service, providerCalls } = createService();

  await assert.rejects(
    () => service.createEmployee(receptionistInput({ role_code: "doctor" })),
    (error) => error.status === 400 && /specialty/.test(error.message),
  );
  assert.equal(providerCalls.createAccount.length, 0);
});

test("the patient role cannot be assigned through employee management", async () => {
  const { service } = createService();

  await assert.rejects(
    () => service.createEmployee(receptionistInput({ role_code: "patient" })),
    (error) => error.status === 400,
  );
});

test("creating an account with a known email is rejected before Firebase", async () => {
  const { service, providerCalls } = createService({
    emails: { "nour@example.com": { id: 1 } },
  });

  await assert.rejects(
    () => service.createEmployee(receptionistInput()),
    (error) => error.status === 409,
  );
  assert.equal(providerCalls.createAccount.length, 0);
});

test("an invalid department is rejected before Firebase", async () => {
  const { service, providerCalls } = createService({ missingDepartment: true });

  await assert.rejects(
    () => service.createEmployee(receptionistInput({ department_id: 999 })),
    (error) => error.status === 400,
  );
  assert.equal(providerCalls.createAccount.length, 0);
});

test("a failed profile insert removes the new Firebase account", async () => {
  const duplicate = Object.assign(new Error("duplicate"), {
    code: "23505",
    constraint: "users_email_key",
  });
  const { service, providerCalls } = createService({
    insertUserError: duplicate,
  });

  await assert.rejects(
    () => service.createEmployee(receptionistInput()),
    (error) => error.status === 409,
  );
  assert.deepEqual(providerCalls.deleteAccount, ["test-new-uid"]);
});

test("employee list filters are parsed and passed to the repository", async () => {
  const { service, calls } = createService();

  const result = await service.listEmployees({
    role: "doctor",
    is_active: "false",
    q: "hana",
  });

  assert.equal(result.employees.length, 1);
  assert.deepEqual(calls.filters, {
    role: "doctor",
    isActive: false,
    q: "hana",
  });
});
