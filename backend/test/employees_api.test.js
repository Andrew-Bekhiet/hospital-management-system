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

describe("Employee account management API (HOS-12)", () => {
  let ctx;
  const adminToken = "dev:demo-admin-dina";

  beforeEach(async () => {
    ctx = await start();
  });

  afterEach(async () => {
    await ctx.close();
  });

  it("lets an administrator list employee accounts", async () => {
    const res = await ctx.request("/admin/employees", { token: adminToken });

    assert.equal(res.status, 200);
    assert.ok(Array.isArray(res.body.employees));
    assert.ok(res.body.employees.some((item) => item.role === "doctor"));
  });

  it("forbids non-administrators from employee management", async () => {
    const receptionist = await ctx.request("/admin/employees", {
      token: "dev:demo-reception-nour",
    });
    const patient = await ctx.request("/admin/employees", {
      token: "dev:demo-patient-mariam",
    });
    assert.equal(receptionist.status, 403);
    assert.equal(patient.status, 403);

    const create = await ctx.request("/admin/employees", {
      method: "POST",
      token: "dev:demo-reception-nour",
      body: {
        name: "Intruder",
        email: "intruder@example.com",
        phone: "+20 100 000 0009",
        password: "long-enough",
        role_code: "receptionist",
      },
    });
    assert.equal(create.status, 403);
  });

  it("creates a receptionist account with a staff number", async () => {
    const res = await ctx.request("/admin/employees", {
      method: "POST",
      token: adminToken,
      body: {
        name: "Yara Fathy",
        email: "yara.fathy@example.com",
        phone: "+20 100 000 0010",
        password: "long-enough",
        role_code: "receptionist",
        department_id: 2,
      },
    });

    assert.equal(res.status, 201);
    assert.equal(res.body.role, "receptionist");
    assert.match(res.body.staff.staff_number, /^R-\d+$/);
    assert.equal(res.body.staff.department.id, 2);
  });

  it("creates a doctor account only with a specialty", async () => {
    const missing = await ctx.request("/admin/employees", {
      method: "POST",
      token: adminToken,
      body: {
        name: "Dr. Missing Specialty",
        email: "missing.specialty@example.com",
        phone: "+20 100 000 0011",
        password: "long-enough",
        role_code: "doctor",
      },
    });
    assert.equal(missing.status, 400);

    const created = await ctx.request("/admin/employees", {
      method: "POST",
      token: adminToken,
      body: {
        name: "Dr. New Heart",
        email: "new.heart@example.com",
        phone: "+20 100 000 0012",
        password: "long-enough",
        role_code: "doctor",
        specialty: "Cardiology",
        license_number: "EG-2001",
      },
    });
    assert.equal(created.status, 201);
    assert.equal(created.body.role, "doctor");
    assert.equal(created.body.doctor.specialty, "Cardiology");
  });

  it("deactivates an account and blocks its token immediately", async () => {
    const created = await ctx.request("/admin/employees", {
      method: "POST",
      token: adminToken,
      body: {
        name: "Tarek Adel",
        email: "tarek.adel@example.com",
        phone: "+20 100 000 0013",
        password: "long-enough",
        role_code: "lab_technician",
      },
    });
    assert.equal(created.status, 201);

    const user = ctx.db.state.users.find(
      (item) => item.email === "tarek.adel@example.com",
    );
    const before = await ctx.request("/auth/me", {
      token: `dev:${user.firebase_uid}`,
    });
    assert.equal(before.status, 200);

    const patched = await ctx.request(`/admin/employees/${user.id}`, {
      method: "PATCH",
      token: adminToken,
      body: { is_active: false },
    });
    assert.equal(patched.status, 200);
    assert.equal(patched.body.is_active, false);

    const after = await ctx.request("/auth/me", {
      token: `dev:${user.firebase_uid}`,
    });
    assert.ok([401, 403].includes(after.status));
    assert.notEqual(after.body?.role, "lab_technician");
  });

  it("does not let an administrator deactivate their own account", async () => {
    const res = await ctx.request("/admin/employees/6", {
      method: "PATCH",
      token: adminToken,
      body: { is_active: false },
    });

    assert.equal(res.status, 400);
  });

  it("documents the new endpoints in the OpenAPI spec", async () => {
    const response = await fetch(`${ctx.rootUrl}/api/openapi.json`);
    const spec = await response.json();

    for (const path of [
      "/auth/register",
      "/auth/login",
      "/auth/logout",
      "/auth/me",
      "/auth/password-reset",
      "/admin/employees",
      "/admin/employees/{id}",
    ]) {
      assert.ok(spec.paths[path], `${path} is missing from OpenAPI`);
    }
  });
});
