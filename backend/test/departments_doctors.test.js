import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { startTestServer } from "./helpers/test_server.js";

describe("Departments & Doctors API (HOS-16)", () => {
  let ctx;

  beforeEach(async () => {
    ctx = await startTestServer();
  });

  afterEach(async () => {
    await ctx.close();
  });

  it("lists departments and restricts management to administrators", async () => {
    const listed = await ctx.request("/departments", {
      token: "dev:demo-patient-mariam",
    });
    assert.equal(listed.status, 200);
    assert.equal(listed.body.departments.length, 2);

    const forbidden = await ctx.request("/departments", {
      method: "POST",
      token: "dev:demo-reception-nour",
      body: { code: "PEDI", name: "Pediatrics" },
    });
    assert.equal(forbidden.status, 403);

    const created = await ctx.request("/departments", {
      method: "POST",
      token: "dev:demo-admin-dina",
      body: { code: "pedi", name: "Pediatrics", phone: "+20 2 0000 1005" },
    });
    assert.equal(created.status, 201);
    assert.equal(created.body.code, "PEDI");

    const updated = await ctx.request(`/departments/${created.body.id}`, {
      method: "PATCH",
      token: "dev:demo-admin-dina",
      body: { description: "Child care" },
    });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.description, "Child care");
  });

  it("lists doctors with department, working days, hours, and duration", async () => {
    const res = await ctx.request("/doctors?department_id=1", {
      token: "dev:demo-patient-mariam",
    });
    assert.equal(res.status, 200);
    assert.equal(res.body.doctors.length, 1);
    const doctor = res.body.doctors[0];
    assert.equal(doctor.name, "Dr. Hana Mostafa");
    assert.equal(doctor.department.code, "CARD");
    assert.deepEqual(doctor.working_days, [1, 3]);
    assert.equal(doctor.schedules[0].start_time, "09:00");
    assert.equal(doctor.schedules[0].slot_minutes, 30);
  });

  it("returns doctor schedule and lets admins add non-overlapping schedules", async () => {
    const sched = await ctx.request("/doctors/1/schedule", {
      token: "dev:demo-patient-mariam",
    });
    assert.equal(sched.status, 200);
    assert.equal(sched.body.timezone, "Africa/Cairo");
    assert.deepEqual(sched.body.working_days, [1, 3]);

    const overlap = await ctx.request("/doctors/1/schedules", {
      method: "POST",
      token: "dev:demo-admin-dina",
      body: {
        day_of_week: 1,
        start_time: "10:00",
        end_time: "12:00",
        slot_minutes: 30,
        valid_from: "2026-01-01",
      },
    });
    assert.equal(overlap.status, 409);

    const added = await ctx.request("/doctors/1/schedules", {
      method: "POST",
      token: "dev:demo-admin-dina",
      body: {
        day_of_week: 5,
        start_time: "10:00",
        end_time: "12:00",
        slot_minutes: 20,
        valid_from: "2026-01-01",
      },
    });
    assert.equal(added.status, 201);
    assert.equal(added.body.day_name, "Friday");
    assert.equal(added.body.slot_minutes, 20);
  });

  it("publishes HOS-16 endpoints in Swagger/OpenAPI spec", async () => {
    const specRes = await fetch(`${ctx.rootUrl}/api/openapi.json`);
    assert.equal(specRes.status, 200);
    const spec = await specRes.json();
    assert.ok(spec.paths["/patients/register"]);
    assert.ok(spec.paths["/patients/me"]);
    assert.ok(spec.paths["/patients"]);
    assert.ok(spec.paths["/patients/{id}"]);
    assert.ok(spec.paths["/patients/{id}/medical"]);
    assert.ok(spec.paths["/departments"]);
    assert.ok(spec.paths["/doctors"]);
    assert.ok(spec.paths["/doctors/{id}/schedule"]);
  });
});
