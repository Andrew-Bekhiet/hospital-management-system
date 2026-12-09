import assert from "node:assert/strict";
import test from "node:test";
import { AppError } from "../src/middleware/error_handler.js";
import { createAuthService } from "../src/features/auth/auth.service.js";
import {
  createContext,
  createFakeAuthProvider,
  createFakeAuthRepo,
  createFakePatientsService,
} from "./helpers/auth_fakes.js";

function createService({
  users = {},
  contexts = {},
  providerOverrides = {},
  patients,
} = {}) {
  const repo = createFakeAuthRepo({ users, contexts });
  const fakePatients = patients ?? createFakePatientsService();
  const { provider, calls } = createFakeAuthProvider(providerOverrides);
  return {
    service: createAuthService({
      repo,
      patientsService: fakePatients,
      provider,
    }),
    calls,
    patients: fakePatients,
  };
}

test("login returns a bearer session with database permissions", async () => {
  const email = "patient@example.com";
  const user = { id: 5, firebase_uid: "uid-5", email, is_active: true };
  const context = createContext({
    id: 5,
    firebase_uid: "uid-5",
    email,
    permissions: ["patients.read_own", "appointments.create"],
  });
  const { service, calls } = createService({
    users: { [email]: user },
    contexts: { "uid-5": context },
  });

  const result = await service.login({
    email: " Patient@Example.com ",
    password: "correct-horse",
  });

  assert.equal(result.access_token, "test:uid-5");
  assert.equal(result.token_type, "Bearer");
  assert.equal(result.expires_in, 3600);
  assert.equal(result.user.id, 5);
  assert.equal(result.user.role, "patient");
  assert.deepEqual(result.user.permissions, [
    "appointments.create",
    "patients.read_own",
  ]);
  assert.equal(calls.signIn[0].email, email);
  assert.equal(calls.signIn[0].password, "correct-horse");
});

test("login rejects a deactivated account after checking the password", async () => {
  const email = "blocked@example.com";
  const user = { id: 6, firebase_uid: "uid-6", email, is_active: false };
  const context = createContext({
    id: 6,
    firebase_uid: "uid-6",
    email,
    is_active: false,
  });
  const { service } = createService({
    users: { [email]: user },
    contexts: { "uid-6": context },
  });

  await assert.rejects(
    () => service.login({ email, password: "correct-horse" }),
    (error) => error.status === 403 && /deactivated/.test(error.message),
  );
});

test("login rejects a Firebase user without a PostgreSQL profile", async () => {
  const email = "orphan@example.com";
  const user = { id: 7, firebase_uid: "uid-7", email, is_active: true };
  const { service } = createService({ users: { [email]: user } });

  await assert.rejects(
    () => service.login({ email, password: "correct-horse" }),
    (error) => error.status === 403 && /not registered/.test(error.message),
  );
});

test("login surfaces an invalid-credentials error from the provider", async () => {
  const email = "patient@example.com";
  const user = { id: 5, firebase_uid: "uid-5", email, is_active: true };
  const { service } = createService({
    users: { [email]: user },
    providerOverrides: {
      signIn: async () => {
        throw new AppError(401, "Email or password is incorrect.");
      },
    },
  });

  await assert.rejects(
    () => service.login({ email, password: "wrong" }),
    (error) => error.status === 401,
  );
});

test("register creates an account, patient profile and session", async () => {
  const context = createContext({
    id: 21,
    firebase_uid: "test-new-uid",
    email: "new@example.com",
    full_name: "New Patient",
  });
  const { service, calls, patients } = createService({
    contexts: { "test-new-uid": context },
  });

  const result = await service.register({
    name: "New Patient",
    email: " New@Example.com ",
    phone: "+20 111 111 1111",
    password: "long-enough",
    gender: "female",
    date_of_birth: "1990-01-01",
    address: "1 Nile Street",
    emergency_contact: {
      name: "Contact",
      relationship: "Sister",
      phone: "+20 122 222 2222",
    },
  });

  assert.equal(result.access_token, "test:test-new-uid");
  assert.equal(result.user.email, "new@example.com");
  assert.equal(calls.createAccount[0].email, "new@example.com");
  assert.equal(patients.calls[0].claims.uid, "test-new-uid");
  assert.equal(patients.calls[0].input.dateOfBirth, "1990-01-01");
  assert.equal(patients.calls[0].input.emergencyContact.name, "Contact");
});

test("register refuses an email that already has a profile", async () => {
  const email = "taken@example.com";
  const { service, calls } = createService({
    users: { [email]: { id: 1, firebase_uid: "uid-1", email } },
  });

  await assert.rejects(
    () =>
      service.register({
        name: "Taken",
        email,
        phone: "+20 111 111 1111",
        password: "long-enough",
      }),
    (error) => error.status === 409,
  );
  assert.equal(calls.createAccount.length, 0);
});

test("register deletes the Firebase account when the profile insert fails", async () => {
  const { service, calls } = createService({
    patients: createFakePatientsService({
      registerError: new Error("database down"),
    }),
  });

  await assert.rejects(
    () =>
      service.register({
        name: "New Patient",
        email: "new@example.com",
        phone: "+20 111 111 1111",
        password: "long-enough",
      }),
    /database down/,
  );
  assert.deepEqual(calls.deleteAccount, ["test-new-uid"]);
});

test("logout revokes tokens and password reset stays generic", async () => {
  const { service, calls } = createService();

  assert.deepEqual(await service.logout({ firebaseUid: "uid-9" }), {
    message: "Signed out.",
  });
  assert.deepEqual(calls.revoked, ["uid-9"]);

  const reset = await service.requestPasswordReset({
    email: "unknown@example.com",
  });
  assert.match(reset.message, /If an account exists/);
  assert.deepEqual(calls.reset, ["unknown@example.com"]);
});

test("me exposes the current role and permissions", async () => {
  const { service } = createService();
  const user = {
    id: 5,
    name: "Patient One",
    email: "patient@example.com",
    phone: "+20 100 000 0000",
    gender: "female",
    role: "patient",
    patientId: 10,
    doctorId: null,
    permissions: new Set(["patients.read_own"]),
  };

  assert.deepEqual(await service.me(user), {
    id: 5,
    name: "Patient One",
    email: "patient@example.com",
    phone: "+20 100 000 0000",
    gender: "female",
    role: "patient",
    is_active: true,
    permissions: ["patients.read_own"],
    patient_id: 10,
    doctor_id: null,
  });
});
