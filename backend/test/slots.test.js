import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { startTestServer } from "./helpers/test_server.js";

describe("GET /api/v1/doctors/:doctorId/slots", () => {
  let ctx;

  beforeEach(async () => {
    ctx = await startTestServer();
  });

  afterEach(async () => {
    await ctx.close();
  });

  it("returns slots matching working days, hours, and slot_minutes", async () => {
    // 2026-12-14 is Monday; Doctor 1 works 09:00-11:00 in 30-min slots
    const res = await ctx.request("/doctors/1/slots?date=2026-12-14", {
      token: "dev:demo-patient-mariam",
    });
    assert.equal(res.status, 200);
    assert.equal(res.body.timezone, "Africa/Cairo");
    assert.deepEqual(
      res.body.slots.map((s) => s.starts_at),
      [
        "2026-12-14T07:00:00.000Z",
        "2026-12-14T07:30:00.000Z",
        "2026-12-14T08:00:00.000Z",
        "2026-12-14T08:30:00.000Z",
      ],
    );
  });

  it("returns no slots on a non-working day", async () => {
    // 2026-12-15 is Tuesday; Doctor 1 only works Mon & Wed
    const res = await ctx.request("/doctors/1/slots?date=2026-12-15", {
      token: "dev:demo-patient-mariam",
    });
    assert.equal(res.status, 200);
    assert.deepEqual(res.body.slots, []);
  });

  it("excludes booked slots and restores cancelled slots", async () => {
    const booked = await ctx.request("/appointments", {
      method: "POST",
      token: "dev:demo-patient-mariam",
      body: { doctor_id: 1, starts_at: "2026-12-14T09:30:00+02:00" },
    });
    assert.equal(booked.status, 201);

    const duringBooking = await ctx.request(
      "/doctors/1/slots?date=2026-12-14",
      { token: "dev:demo-patient-mariam" },
    );
    assert.equal(duringBooking.body.slots.length, 3);
    assert.ok(
      !duringBooking.body.slots.some(
        (s) => s.starts_at === "2026-12-14T07:30:00.000Z",
      ),
    );

    const cancelled = await ctx.request(`/appointments/${booked.body.id}`, {
      method: "DELETE",
      token: "dev:demo-patient-mariam",
    });
    assert.equal(cancelled.status, 204);

    const afterCancel = await ctx.request("/doctors/1/slots?date=2026-12-14", {
      token: "dev:demo-patient-mariam",
    });
    assert.equal(afterCancel.body.slots.length, 4);
  });
});
