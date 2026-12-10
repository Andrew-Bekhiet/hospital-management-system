import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { startTestServer } from "./helpers/test_server.js";

const MARIAM = "dev:demo-patient-mariam";
const SALMA = "dev:demo-patient-salma";
const HANA = "dev:demo-doctor-hana";
const RECEPTION = "dev:demo-reception-nour";
const ADMIN = "dev:demo-admin-dina";

async function book(ctx, token, startsAt) {
  return ctx.request("/appointments", {
    method: "POST",
    token,
    body: { doctor_id: 1, starts_at: startsAt },
  });
}

describe("Notifications API", () => {
  let ctx;

  beforeEach(async () => {
    ctx = await startTestServer();
  });

  afterEach(async () => {
    await ctx.close();
  });

  it("creates a booking notification for the patient who booked", async () => {
    const booked = await book(ctx, MARIAM, "2026-12-14T09:00:00+02:00");
    assert.equal(booked.status, 201);

    const list = await ctx.request("/notifications", { token: MARIAM });
    assert.equal(list.status, 200);
    assert.equal(list.body[0].type, "booking");
    assert.equal(list.body[0].title, "Appointment booked");
    assert.match(list.body[0].body, /Dr\. Hana Mostafa/);
    assert.equal(list.body[0].is_read, false);
    assert.equal(list.body[0].read_at, null);
  });

  it("notifies the patient on reschedule and cancellation", async () => {
    const booked = await book(ctx, MARIAM, "2026-12-14T09:00:00+02:00");

    const moved = await ctx.request(
      `/appointments/${booked.body.id}/reschedule`,
      {
        method: "PATCH",
        token: MARIAM,
        body: { starts_at: "2026-12-14T10:00:00+02:00" },
      },
    );
    assert.equal(moved.status, 200);

    const cancelled = await ctx.request(`/appointments/${booked.body.id}`, {
      method: "DELETE",
      token: MARIAM,
    });
    assert.equal(cancelled.status, 204);

    const list = await ctx.request("/notifications", { token: MARIAM });
    const titles = list.body.map((item) => item.title);
    assert.deepEqual(titles.slice(0, 3), [
      "Appointment cancelled",
      "Appointment rescheduled",
      "Appointment booked",
    ]);
    assert.ok(list.body.slice(0, 3).every((item) => item.type === "booking"));
  });

  it("returns only the caller's notifications", async () => {
    const mariam = await ctx.request("/notifications", { token: MARIAM });
    const salma = await ctx.request("/notifications", { token: SALMA });
    const admin = await ctx.request("/notifications", { token: ADMIN });

    assert.deepEqual(
      mariam.body.map((item) => item.id),
      [1, 2],
    );
    assert.deepEqual(
      salma.body.map((item) => item.id),
      [3],
    );
    assert.deepEqual(admin.body, []);
  });

  it("marks a notification as read and is idempotent", async () => {
    const first = await ctx.request("/notifications/1/read", {
      method: "PATCH",
      token: MARIAM,
    });
    assert.equal(first.status, 200);
    assert.equal(first.body.is_read, true);
    assert.ok(first.body.read_at);

    const again = await ctx.request("/notifications/1/read", {
      method: "PATCH",
      token: MARIAM,
    });
    assert.equal(again.status, 200);
    assert.equal(again.body.is_read, true);
    assert.equal(again.body.read_at, first.body.read_at);
  });

  it("does not let a patient read another patient's notification", async () => {
    const res = await ctx.request("/notifications/3/read", {
      method: "PATCH",
      token: MARIAM,
    });
    assert.equal(res.status, 404);
  });

  it("requires authentication for notifications", async () => {
    const list = await ctx.request("/notifications");
    assert.equal(list.status, 401);
    const mark = await ctx.request("/notifications/1/read", {
      method: "PATCH",
    });
    assert.equal(mark.status, 401);
  });
});

describe("Lab result release", () => {
  let ctx;

  beforeEach(async () => {
    ctx = await startTestServer();
  });

  afterEach(async () => {
    await ctx.close();
  });

  it("releases an uploaded result and notifies the patient", async () => {
    const released = await ctx.request("/lab-orders/2/release", {
      method: "POST",
      token: HANA,
    });
    assert.equal(released.status, 200);
    assert.equal(released.body.status, "released");
    assert.ok(released.body.released_at);

    const list = await ctx.request("/notifications", { token: SALMA });
    assert.equal(list.body[0].type, "lab_result");
    assert.equal(list.body[0].title, "Lab result released");
    assert.match(list.body[0].body, /Liver Function Test/);
  });

  it("rejects a second release and results that were not uploaded", async () => {
    const first = await ctx.request("/lab-orders/2/release", {
      method: "POST",
      token: HANA,
    });
    assert.equal(first.status, 200);

    const second = await ctx.request("/lab-orders/2/release", {
      method: "POST",
      token: HANA,
    });
    assert.equal(second.status, 409);

    const unuploaded = await ctx.request("/lab-orders/3/release", {
      method: "POST",
      token: HANA,
    });
    assert.equal(unuploaded.status, 409);
  });

  it("rejects release by patients and by doctors who do not own the encounter", async () => {
    const asPatient = await ctx.request("/lab-orders/2/release", {
      method: "POST",
      token: SALMA,
    });
    assert.equal(asPatient.status, 403);

    const asOtherDoctor = await ctx.request("/lab-orders/2/release", {
      method: "POST",
      token: "dev:demo-doctor-omar",
    });
    assert.equal(asOtherDoctor.status, 403);
  });

  it("returns 404 for an unknown lab order", async () => {
    const res = await ctx.request("/lab-orders/99/release", {
      method: "POST",
      token: HANA,
    });
    assert.equal(res.status, 404);
  });
});

describe("Administrator statistics", () => {
  let ctx;

  beforeEach(async () => {
    ctx = await startTestServer();
  });

  afterEach(async () => {
    await ctx.close();
  });

  it("returns appointments per day, per department, no-shows and patients", async () => {
    const first = await book(ctx, MARIAM, "2026-12-14T09:00:00+02:00");
    const second = await book(ctx, SALMA, "2026-12-14T09:30:00+02:00");
    assert.equal(first.status, 201);
    assert.equal(second.status, 201);

    const noShow = await ctx.request(`/appointments/${second.body.id}/status`, {
      method: "PATCH",
      token: HANA,
      body: { status: "no_show" },
    });
    assert.equal(noShow.status, 200);

    const stats = await ctx.request(
      "/admin/statistics?from=2026-12-14&to=2026-12-14",
      { token: ADMIN },
    );
    assert.equal(stats.status, 200);
    assert.deepEqual(stats.body.range, {
      from: "2026-12-14",
      to: "2026-12-14",
      timezone: "Africa/Cairo",
    });
    assert.deepEqual(stats.body.appointments_per_day, [
      { date: "2026-12-14", count: 2 },
    ]);
    assert.equal(stats.body.no_shows, 1);
    assert.equal(stats.body.patient_count, 2);

    const cardiology = stats.body.appointments_per_department.find(
      (row) => row.department_code === "CARD",
    );
    assert.equal(cardiology.count, 2);
  });

  it("defaults to the last 30 Cairo days", async () => {
    const stats = await ctx.request("/admin/statistics", { token: ADMIN });
    assert.equal(stats.status, 200);
    assert.ok(stats.body.appointments_per_day.length >= 1);
    assert.equal(stats.body.patient_count, 2);
  });

  it("rejects invalid date ranges", async () => {
    const reversed = await ctx.request(
      "/admin/statistics?from=2026-12-15&to=2026-12-14",
      { token: ADMIN },
    );
    assert.equal(reversed.status, 400);

    const malformed = await ctx.request("/admin/statistics?from=14-12-2026", {
      token: ADMIN,
    });
    assert.equal(malformed.status, 400);
  });

  it("only lets administrators read statistics", async () => {
    for (const token of [MARIAM, HANA, RECEPTION]) {
      const res = await ctx.request("/admin/statistics", { token });
      assert.equal(res.status, 403);
    }

    const anonymous = await ctx.request("/admin/statistics");
    assert.equal(anonymous.status, 401);
  });
});

describe("HOS-25 API documentation", () => {
  let ctx;

  beforeEach(async () => {
    ctx = await startTestServer();
  });

  afterEach(async () => {
    await ctx.close();
  });

  it("publishes notification, lab release and statistics endpoints", async () => {
    const specRes = await fetch(`${ctx.rootUrl}/api/openapi.json`);
    assert.equal(specRes.status, 200);
    const spec = await specRes.json();

    assert.ok(spec.paths["/notifications"]);
    assert.ok(spec.paths["/notifications/{id}/read"]);
    assert.ok(spec.paths["/lab-orders/{id}/release"]);
    assert.ok(spec.paths["/admin/statistics"]);
    assert.ok(spec.components.schemas.Notification);
    assert.ok(spec.components.schemas.DashboardStatistics);

    const docsRes = await fetch(`${ctx.rootUrl}/api/docs/`);
    assert.equal(docsRes.status, 200);
  });
});
