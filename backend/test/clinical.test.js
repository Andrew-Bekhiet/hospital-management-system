import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { startTestServer } from "./helpers/test_server.js";

const pdfBytes = Buffer.from("%PDF-1.4\nHMS test document\n");

function pdfForm(fields = {}) {
  const form = new FormData();
  for (const [name, value] of Object.entries(fields)) {
    form.append(name, String(value));
  }
  form.append(
    "file",
    new Blob([pdfBytes], { type: "application/pdf" }),
    "clinical-record.pdf",
  );
  return form;
}

describe("Clinical records API (HOS-24)", () => {
  let ctx;

  beforeEach(async () => {
    ctx = await startTestServer();
  });

  afterEach(async () => {
    await ctx.close();
  });

  it("creates encounters, prescriptions, and lab orders for a doctor's visit", async () => {
    const encounter = await ctx.request("/encounters", {
      method: "POST",
      token: "dev:demo-doctor-hana",
      body: pdfForm({ patient_id: 1, visit_date: "2026-12-09" }),
    });
    assert.equal(encounter.status, 201);
    assert.equal(encounter.body.patient_id, 1);
    assert.equal(encounter.body.doctor.id, 1);
    assert.equal(encounter.body.record_file_name, "clinical-record.pdf");

    const prescription = await ctx.request(
      `/encounters/${encounter.body.id}/prescriptions`,
      {
        method: "POST",
        token: "dev:demo-doctor-hana",
        body: {
          items: [
            {
              medication: "Medicine A",
              dosage: "10 mg",
              instructions: "Once daily",
            },
            {
              medication: "Medicine B",
              dosage: "5 mg",
              instructions: "As needed",
            },
          ],
        },
      },
    );
    assert.equal(prescription.status, 201);
    assert.equal(prescription.body.items.length, 2);

    const order = await ctx.request(
      `/encounters/${encounter.body.id}/lab-orders`,
      {
        method: "POST",
        token: "dev:demo-doctor-hana",
        body: { lab_test_id: 1 },
      },
    );
    assert.equal(order.status, 201);
    assert.equal(order.body.status, "pending");

    const personalEncounters = await ctx.request("/patients/me/encounters", {
      token: "dev:demo-patient-mariam",
    });
    assert.ok(
      personalEncounters.body.some((item) => item.id === encounter.body.id),
    );
    const personalPrescriptions = await ctx.request(
      "/patients/me/prescriptions",
      { token: "dev:demo-patient-mariam" },
    );
    assert.ok(
      personalPrescriptions.body.some(
        (item) => item.id === prescription.body.id && item.items.length === 2,
      ),
    );
    const otherPatientPrescriptions = await ctx.request(
      "/patients/me/prescriptions",
      { token: "dev:demo-patient-salma" },
    );
    assert.equal(
      otherPatientPrescriptions.body.some(
        (item) => item.id === prescription.body.id,
      ),
      false,
    );

    const record = await fetch(
      `${ctx.baseUrl}/encounters/${encounter.body.id}/record`,
      { headers: { Authorization: "Bearer dev:demo-patient-mariam" } },
    );
    assert.equal(record.status, 200);
    assert.equal(record.headers.get("content-type"), "application/pdf");
    assert.deepEqual(Buffer.from(await record.arrayBuffer()), pdfBytes);

    const otherPatientRecord = await fetch(
      `${ctx.baseUrl}/encounters/${encounter.body.id}/record`,
      { headers: { Authorization: "Bearer dev:demo-patient-salma" } },
    );
    assert.equal(otherPatientRecord.status, 403);
  });

  it("rejects non-string prescription fields as invalid input", async () => {
    const response = await ctx.request("/encounters/1/prescriptions", {
      method: "POST",
      token: "dev:demo-doctor-hana",
      body: {
        items: [
          {
            medication: 42,
            dosage: "10 mg",
            instructions: "Once daily",
          },
        ],
      },
    });

    assert.equal(response.status, 400);
  });

  it("keeps lab results private until a doctor releases them", async () => {
    const created = await ctx.request("/encounters/1/lab-orders", {
      method: "POST",
      token: "dev:demo-doctor-hana",
      body: { lab_test_id: 1 },
    });
    const orderId = created.body.id;

    const pendingOrders = await ctx.request("/lab-orders?status=pending", {
      token: "dev:demo-lab-tarek",
    });
    assert.ok(
      pendingOrders.body.lab_orders.some((order) => order.id === orderId),
    );

    const prematureReview = await ctx.request(`/lab-orders/${orderId}/status`, {
      method: "PATCH",
      token: "dev:demo-lab-tarek",
      body: { status: "ready_for_review" },
    });
    assert.equal(prematureReview.status, 409);

    const inProgress = await ctx.request(`/lab-orders/${orderId}/status`, {
      method: "PATCH",
      token: "dev:demo-lab-tarek",
      body: { status: "in_progress" },
    });
    assert.equal(inProgress.body.status, "in_progress");

    const uploaded = await ctx.request(`/lab-orders/${orderId}/result`, {
      method: "POST",
      token: "dev:demo-lab-tarek",
      body: pdfForm(),
    });
    assert.equal(uploaded.status, 201);

    const patientOrdersBeforeRelease = await ctx.request(
      "/patients/me/lab-orders",
      { token: "dev:demo-patient-mariam" },
    );
    const hiddenOrder = patientOrdersBeforeRelease.body.find(
      (order) => order.id === orderId,
    );
    assert.equal(hiddenOrder.status, "in_progress");
    assert.equal(hiddenOrder.result, null);
    const otherPatientOrders = await ctx.request("/patients/me/lab-orders", {
      token: "dev:demo-patient-salma",
    });
    assert.equal(
      otherPatientOrders.body.some((order) => order.id === orderId),
      false,
    );

    const hiddenDownload = await fetch(
      `${ctx.baseUrl}/lab-orders/${orderId}/result`,
      { headers: { Authorization: "Bearer dev:demo-patient-mariam" } },
    );
    assert.equal(hiddenDownload.status, 404);

    const ready = await ctx.request(`/lab-orders/${orderId}/status`, {
      method: "PATCH",
      token: "dev:demo-lab-tarek",
      body: { status: "ready_for_review" },
    });
    assert.equal(ready.body.status, "ready_for_review");

    const technicianRelease = await ctx.request(
      `/lab-orders/${orderId}/release`,
      { method: "POST", token: "dev:demo-lab-tarek" },
    );
    assert.equal(technicianRelease.status, 403);

    const released = await ctx.request(`/lab-orders/${orderId}/release`, {
      method: "POST",
      token: "dev:demo-doctor-hana",
    });
    assert.equal(released.status, 200);
    assert.equal(released.body.status, "released");

    const patientOrdersAfterRelease = await ctx.request(
      "/patients/me/lab-orders",
      { token: "dev:demo-patient-mariam" },
    );
    const visibleOrder = patientOrdersAfterRelease.body.find(
      (order) => order.id === orderId,
    );
    assert.equal(visibleOrder.result.file_name, "clinical-record.pdf");

    const result = await fetch(`${ctx.baseUrl}/lab-orders/${orderId}/result`, {
      headers: { Authorization: "Bearer dev:demo-patient-mariam" },
    });
    assert.equal(result.status, 200);
    assert.deepEqual(Buffer.from(await result.arrayBuffer()), pdfBytes);

    const otherPatientResult = await fetch(
      `${ctx.baseUrl}/lab-orders/${orderId}/result`,
      { headers: { Authorization: "Bearer dev:demo-patient-salma" } },
    );
    assert.equal(otherPatientResult.status, 403);
  });

  it("documents clinical workflow endpoints in OpenAPI", async () => {
    const response = await fetch(`${ctx.rootUrl}/api/openapi.json`);
    const spec = await response.json();

    for (const path of [
      "/encounters",
      "/encounters/{id}/record",
      "/encounters/{id}/prescriptions",
      "/encounters/{id}/lab-orders",
      "/lab-tests",
      "/lab-orders",
      "/lab-orders/{id}/status",
      "/lab-orders/{id}/result",
      "/lab-orders/{id}/release",
      "/patients/me/encounters",
      "/patients/me/prescriptions",
      "/patients/me/lab-orders",
    ]) {
      assert.ok(spec.paths[path], `missing OpenAPI path ${path}`);
    }
  });
});
