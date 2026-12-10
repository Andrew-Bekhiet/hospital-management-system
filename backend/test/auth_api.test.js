import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { createDevAuthProvider } from "../src/auth/dev_provider.js";
import { startTestServer } from "./helpers/test_server.js";

const PASSWORD = "test-password";

function start() {
  return startTestServer({
    authProvider: createDevAuthProvider({ password: PASSWORD }),
  });
}

describe("Auth API (HOS-12)", () => {
  let ctx;

  beforeEach(async () => {
    ctx = await start();
  });

  afterEach(async () => {
    await ctx.close();
  });

  it("signs in with email and password and returns the database role and permissions", async () => {
    const res = await ctx.request("/auth/login", {
      method: "POST",
      body: { email: "mariam@example.com", password: PASSWORD },
    });

    assert.equal(res.status, 200);
    assert.equal(res.body.access_token, "dev:demo-patient-mariam");
    assert.equal(res.body.token_type, "Bearer");
    assert.equal(res.body.user.id, 1);
    assert.equal(res.body.user.name, "Mariam Adel");
    assert.equal(res.body.user.role, "patient");
    assert.ok(res.body.user.permissions.includes("patients.read_own"));
  });

  it("rejects a wrong password", async () => {
    const res = await ctx.request("/auth/login", {
      method: "POST",
      body: { email: "mariam@example.com", password: "wrong-password" },
    });

    assert.equal(res.status, 401);
  });

  it("rejects an unknown email", async () => {
    const res = await ctx.request("/auth/login", {
      method: "POST",
      body: { email: "nobody@example.com", password: PASSWORD },
    });

    assert.equal(res.status, 401);
  });

  it("blocks a deactivated account from logging in", async () => {
    const user = ctx.db.state.users.find(
      (item) => item.firebase_uid === "demo-patient-mariam",
    );
    user.is_active = false;

    const res = await ctx.request("/auth/login", {
      method: "POST",
      body: { email: "mariam@example.com", password: PASSWORD },
    });

    assert.equal(res.status, 403);
    assert.match(res.body.message, /deactivated/i);
  });

  it("returns the current user from a bearer token", async () => {
    const res = await ctx.request("/auth/me", {
      token: "dev:demo-patient-mariam",
    });

    assert.equal(res.status, 200);
    assert.equal(res.body.id, 1);
    assert.equal(res.body.role, "patient");
    assert.equal(res.body.is_active, true);
    assert.equal(res.body.patient_id, 1);
    assert.equal(res.body.doctor_id, null);
    assert.ok(Array.isArray(res.body.permissions));
  });

  it("requires a token for the current user", async () => {
    const res = await ctx.request("/auth/me");

    assert.equal(res.status, 401);
  });

  it("revokes the token session on logout", async () => {
    const login = await ctx.request("/auth/login", {
      method: "POST",
      body: { email: "mariam@example.com", password: PASSWORD },
    });
    assert.equal(login.status, 200);

    const logout = await ctx.request("/auth/logout", {
      method: "POST",
      token: login.body.access_token,
    });
    assert.equal(logout.status, 200);

    const me = await ctx.request("/auth/me", {
      token: login.body.access_token,
    });
    assert.equal(me.status, 401);
  });

  it("registers a patient without an administrator and returns a session", async () => {
    const res = await ctx.request("/auth/register", {
      method: "POST",
      body: {
        name: "Khaled Nabil",
        email: "khaled.nabil@example.com",
        phone: "+20 100 000 0008",
        password: "long-enough",
        gender: "male",
        date_of_birth: "1992-04-03",
      },
    });

    assert.equal(res.status, 201);
    assert.equal(res.body.user.role, "patient");
    assert.equal(res.body.user.email, "khaled.nabil@example.com");

    const user = ctx.db.state.users.find(
      (item) => item.email === "khaled.nabil@example.com",
    );
    assert.ok(user);
    const patient = ctx.db.state.patients.find(
      (item) => item.user_id === user.id,
    );
    assert.match(patient.patient_number, /^P-\d+$/);

    const me = await ctx.request("/auth/me", {
      token: res.body.access_token,
    });
    assert.equal(me.status, 200);
    assert.equal(me.body.patient_id, patient.id);
  });

  it("rejects registration with an existing email", async () => {
    const res = await ctx.request("/auth/register", {
      method: "POST",
      body: {
        name: "Mariam Again",
        email: "mariam@example.com",
        phone: "+20 100 000 0001",
        password: "long-enough",
      },
    });

    assert.equal(res.status, 409);
  });

  it("returns the same password-reset message for known and unknown emails", async () => {
    const known = await ctx.request("/auth/password-reset", {
      method: "POST",
      body: { email: "mariam@example.com" },
    });
    const unknown = await ctx.request("/auth/password-reset", {
      method: "POST",
      body: { email: "nobody@example.com" },
    });

    assert.equal(known.status, 200);
    assert.equal(unknown.status, 200);
    assert.equal(known.body.message, unknown.body.message);
  });
});
