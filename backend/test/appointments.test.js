import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { startTestServer } from "./helpers/test_server.js";

describe("Appointments API", () => {
  let ctx;

  beforeEach(async () => {
    ctx = await startTestServer();
  });

  afterEach(async () => {
    await ctx.close();
  });

  it("prevents concurrent double booking when two patients book the same slot", async () => {
    const payload = { doctor_id: 1, starts_at: "2026-12-14T09:00:00+02:00" };
    const [res1, res2] = await Promise.all([
      ctx.request("/appointments", {
        method: "POST",
        token: "dev:demo-patient-mariam",
        body: payload,
      }),
      ctx.request("/appointments", {
        method: "POST",
        token: "dev:demo-patient-salma",
        body: payload,
      }),
    ]);

    const statuses = [res1.status, res2.status].sort();
    assert.deepEqual(statuses, [201, 409]);

    const loser = res1.status === 409 ? res1 : res2;
    assert.match(loser.body.message, /already|just booked/i);
  });

  it("rejects booking outside the doctor's schedule", async () => {
    const res = await ctx.request("/appointments", {
      method: "POST",
      token: "dev:demo-patient-mariam",
      body: { doctor_id: 1, starts_at: "2026-12-14T15:00:00+02:00" },
    });
    assert.equal(res.status, 422);
  });

  it("reschedules to an open slot and rejects rescheduling to a taken slot", async () => {
    const first = await ctx.request("/appointments", {
      method: "POST",
      token: "dev:demo-patient-mariam",
      body: { doctor_id: 1, starts_at: "2026-12-14T09:00:00+02:00" },
    });
    const second = await ctx.request("/appointments", {
      method: "POST",
      token: "dev:demo-patient-salma",
      body: { doctor_id: 1, starts_at: "2026-12-14T09:30:00+02:00" },
    });

    const conflict = await ctx.request(
      `/appointments/${first.body.id}/reschedule`,
      {
        method: "PATCH",
        token: "dev:demo-patient-mariam",
        body: { starts_at: "2026-12-14T09:30:00+02:00" },
      },
    );
    assert.equal(conflict.status, 409);

    const moved = await ctx.request(
      `/appointments/${first.body.id}/reschedule`,
      {
        method: "PATCH",
        token: "dev:demo-patient-mariam",
        body: { starts_at: "2026-12-14T10:00:00+02:00" },
      },
    );
    assert.equal(moved.status, 200);
    assert.equal(moved.body.starts_at, "2026-12-14T08:00:00.000Z");
    assert.equal(second.status, 201);
  });

  it("enforces sensible status order across check-in, in_progress, and completed", async () => {
    const booked = await ctx.request("/appointments", {
      method: "POST",
      token: "dev:demo-patient-mariam",
      body: { doctor_id: 1, starts_at: "2026-12-14T09:00:00+02:00" },
    });

    const premature = await ctx.request(
      `/appointments/${booked.body.id}/status`,
      {
        method: "PATCH",
        token: "dev:demo-doctor-hana",
        body: { status: "in_progress" },
      },
    );
    assert.equal(premature.status, 409);

    const checkedIn = await ctx.request(
      `/appointments/${booked.body.id}/check-in`,
      { method: "POST", token: "dev:demo-reception-nour" },
    );
    assert.equal(checkedIn.status, 201);

    const inProgress = await ctx.request(
      `/appointments/${booked.body.id}/status`,
      {
        method: "PATCH",
        token: "dev:demo-doctor-hana",
        body: { status: "in_progress" },
      },
    );
    assert.equal(inProgress.status, 200);
    assert.equal(inProgress.body.status, "in_progress");

    const completed = await ctx.request(
      `/appointments/${booked.body.id}/status`,
      {
        method: "PATCH",
        token: "dev:demo-doctor-hana",
        body: { status: "completed" },
      },
    );
    assert.equal(completed.status, 200);
    assert.equal(completed.body.status, "completed");

    const afterTerminal = await ctx.request(`/appointments/${booked.body.id}`, {
      method: "DELETE",
      token: "dev:demo-patient-mariam",
    });
    assert.equal(afterTerminal.status, 409);
  });

  it("returns daily and weekly schedule views scoped by role", async () => {
    await ctx.request("/appointments", {
      method: "POST",
      token: "dev:demo-patient-mariam",
      body: { doctor_id: 1, starts_at: "2026-12-14T09:00:00+02:00" },
    });
    await ctx.request("/appointments", {
      method: "POST",
      token: "dev:demo-patient-salma",
      body: { doctor_id: 1, starts_at: "2026-12-16T09:00:00+02:00" },
    });

    const dailyStaff = await ctx.request(
      "/appointments?view=daily&date=2026-12-14",
      { token: "dev:demo-reception-nour" },
    );
    assert.equal(dailyStaff.status, 200);
    assert.equal(dailyStaff.body.appointments.length, 1);

    const weeklyStaff = await ctx.request(
      "/appointments?view=weekly&date=2026-12-14",
      { token: "dev:demo-reception-nour" },
    );
    assert.equal(weeklyStaff.status, 200);
    assert.equal(weeklyStaff.body.appointments.length, 2);

    const weeklyPatient = await ctx.request(
      "/appointments?view=weekly&date=2026-12-14",
      { token: "dev:demo-patient-mariam" },
    );
    assert.equal(weeklyPatient.status, 200);
    assert.equal(weeklyPatient.body.appointments.length, 1);
  });

  it("publishes HOS-23 endpoints in Swagger/OpenAPI spec", async () => {
    const specRes = await fetch(`${ctx.rootUrl}/api/openapi.json`);
    assert.equal(specRes.status, 200);
    const spec = await specRes.json();
    assert.ok(spec.paths["/doctors/{doctorId}/slots"]);
    assert.ok(spec.paths["/appointments"]);
    assert.ok(spec.paths["/appointments/{id}/reschedule"]);
    assert.ok(spec.paths["/appointments/{id}/check-in"]);
    assert.ok(spec.paths["/queue"]);
    assert.ok(spec.paths["/patients/me/queue-ticket"]);

    const docsRes = await fetch(`${ctx.rootUrl}/api/docs/`);
    assert.equal(docsRes.status, 200);
  });
});
