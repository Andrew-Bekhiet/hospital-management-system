import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import {
  localDateTimeToUtc,
  todayInTimezone,
} from "../src/utils/cairo_time.js";
import { startTestServer } from "./helpers/test_server.js";

describe("Queue API", () => {
  let ctx;

  beforeEach(async () => {
    ctx = await startTestServer();
  });

  afterEach(async () => {
    await ctx.close();
  });

  it("assigns sequential queue numbers and scopes queue visibility by role", async () => {
    const today = todayInTimezone();
    ctx.db.state.schedules.push({
      id: 99,
      doctor_id: 1,
      day_of_week: ((new Date(`${today}T12:00:00Z`).getUTCDay() + 6) % 7) + 1,
      start_time: "08:00:00",
      end_time: "18:00:00",
      slot_minutes: 30,
      valid_from: "2026-01-01",
      valid_to: null,
      is_active: true,
    });

    const appt1 = await ctx.request("/appointments", {
      method: "POST",
      token: "dev:demo-patient-mariam",
      body: {
        doctor_id: 1,
        starts_at: localDateTimeToUtc(today, "09:00:00").toISOString(),
      },
    });
    const appt2 = await ctx.request("/appointments", {
      method: "POST",
      token: "dev:demo-patient-salma",
      body: {
        doctor_id: 1,
        starts_at: localDateTimeToUtc(today, "09:30:00").toISOString(),
      },
    });

    const q1 = await ctx.request(`/appointments/${appt1.body.id}/check-in`, {
      method: "POST",
      token: "dev:demo-reception-nour",
    });
    assert.equal(q1.status, 201);
    assert.equal(q1.body.queue_number, 1);

    const dup = await ctx.request(`/appointments/${appt1.body.id}/check-in`, {
      method: "POST",
      token: "dev:demo-reception-nour",
    });
    assert.equal(dup.status, 409);

    const q2 = await ctx.request(`/appointments/${appt2.body.id}/check-in`, {
      method: "POST",
      token: "dev:demo-reception-nour",
    });
    assert.equal(q2.status, 201);
    assert.equal(q2.body.queue_number, 2);

    const staffQueue = await ctx.request(`/queue?date=${today}`, {
      token: "dev:demo-reception-nour",
    });
    assert.equal(staffQueue.status, 200);
    assert.equal(staffQueue.body.entries.length, 2);

    const salmaQueue = await ctx.request(`/queue?date=${today}`, {
      token: "dev:demo-patient-salma",
    });
    assert.equal(salmaQueue.status, 200);
    assert.equal(salmaQueue.body.entries.length, 1);
    assert.equal(salmaQueue.body.entries[0].queue_number, 2);
    assert.equal(salmaQueue.body.entries[0].position, 2);

    const ticket = await ctx.request("/patients/me/queue-ticket", {
      token: "dev:demo-patient-salma",
    });
    assert.equal(ticket.status, 200);
    assert.equal(ticket.body.queue_number, 2);
    assert.equal(ticket.body.position, 2);
    assert.equal(ticket.body.estimated_wait_minutes, 30);
  });

  it("supports walk-in check-in and queue transitions completing the appointment", async () => {
    const today = todayInTimezone();
    ctx.db.state.schedules.push({
      id: 98,
      doctor_id: 2,
      day_of_week: ((new Date(`${today}T12:00:00Z`).getUTCDay() + 6) % 7) + 1,
      start_time: "08:00:00",
      end_time: "18:00:00",
      slot_minutes: 30,
      valid_from: "2026-01-01",
      valid_to: null,
      is_active: true,
    });

    const walkIn = await ctx.request("/queue/check-in", {
      method: "POST",
      token: "dev:demo-reception-nour",
      body: { patient_id: 1, doctor_id: 2 },
    });
    assert.equal(walkIn.status, 201);
    assert.equal(walkIn.body.queue_number, 1);
    assert.equal(walkIn.body.appointment_id, null);

    const called = await ctx.request(`/queue/${walkIn.body.id}/status`, {
      method: "PATCH",
      token: "dev:demo-reception-nour",
      body: { status: "called" },
    });
    assert.equal(called.status, 200);
    assert.equal(called.body.status, "called");
    assert.equal(called.body.position, 0);

    const completed = await ctx.request(`/queue/${walkIn.body.id}/status`, {
      method: "PATCH",
      token: "dev:demo-reception-nour",
      body: { status: "completed" },
    });
    assert.equal(completed.status, 200);
    assert.equal(completed.body.status, "completed");
  });
});
