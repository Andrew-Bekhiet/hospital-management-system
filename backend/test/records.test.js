import assert from "node:assert/strict";
import { afterEach, beforeEach, describe, it } from "node:test";
import { renderPdf } from "../src/utils/pdf_document.js";
import { startTestServer } from "./helpers/test_server.js";

const MARIAM = "dev:demo-patient-mariam";
const SALMA = "dev:demo-patient-salma";
const DOCTOR = "dev:demo-doctor-omar";
const RECEPTIONIST = "dev:demo-reception-nour";
const ADMINISTRATOR = "dev:demo-admin-dina";

function assertValidPdf(bytes) {
  const pdf = bytes.toString("latin1");
  assert.ok(pdf.startsWith("%PDF-1.4\n"), "starts with the PDF header");
  assert.ok(pdf.endsWith("%%EOF\n"), "ends with %%EOF");

  const xrefOffset = Number(pdf.match(/startxref\n(\d+)\n%%EOF\n$/)[1]);
  assert.equal(pdf.slice(xrefOffset, xrefOffset + 5), "xref\n");

  const [, count, entries] = pdf
    .slice(xrefOffset)
    .match(/^xref\n0 (\d+)\n((?:\d{10} \d{5} [fn] \n)+)trailer/);
  const offsets = entries
    .match(/.{20}/gs)
    .slice(1)
    .map((entry) => Number(entry.slice(0, 10)));
  assert.equal(offsets.length, Number(count) - 1);
  offsets.forEach((offset, index) => {
    assert.ok(
      pdf.startsWith(`${index + 1} 0 obj\n`, offset),
      `xref entry ${index + 1} points at its object`,
    );
  });

  const [, length, stream] = pdf.match(
    /<< \/Length (\d+) >>\nstream\n([\s\S]*?)\nendstream/,
  );
  assert.equal(Number(length), Buffer.byteLength(stream, "latin1"));
  return pdf;
}

describe("PDF document", () => {
  it("escapes parentheses and backslashes and keeps the xref valid", () => {
    const pdf = assertValidPdf(
      renderPdf({ title: "Visit (draft)", lines: ["C:\\temp", "Nour ✓"] }),
    );
    assert.ok(pdf.includes("(Visit \\(draft\\)) Tj"));
    assert.ok(pdf.includes("(C:\\\\temp) Tj"));
    assert.ok(pdf.includes("(Nour ?) Tj"), "non-Latin-1 text is replaced");
  });
});

describe("Record and lab result downloads (HOS-46)", () => {
  let ctx;

  beforeEach(async () => {
    ctx = await startTestServer();
  });

  afterEach(async () => {
    await ctx.close();
  });

  async function download(path, token) {
    const response = await fetch(`${ctx.baseUrl}${path}`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    const body = Buffer.from(await response.arrayBuffer());
    return {
      status: response.status,
      type: response.headers.get("content-type"),
      disposition: response.headers.get("content-disposition"),
      body,
      message: response.ok ? null : JSON.parse(body.toString()).message,
    };
  }

  it("lets the owning patient download a visit record as an inline PDF", async () => {
    const res = await download("/encounters/1/record", MARIAM);

    assert.equal(res.status, 200);
    assert.equal(res.type, "application/pdf");
    assert.equal(res.disposition, 'inline; filename="visit-2026-12-07.pdf"');
    const pdf = assertValidPdf(res.body);
    assert.ok(pdf.includes("Patient: Mariam Adel \\(P-1001\\)"));
    assert.ok(pdf.includes("Visit date: 2026-12-07"));
    assert.ok(pdf.includes("Department: Cardiology"));
  });

  it("applies the medical-summary access rule to visit records", async () => {
    assert.equal((await download("/encounters/1/record", DOCTOR)).status, 200);
    assert.equal((await download("/encounters/1/record", SALMA)).status, 403);
    assert.equal(
      (await download("/encounters/1/record", RECEPTIONIST)).status,
      403,
    );
    assert.equal(
      (await download("/encounters/1/record", ADMINISTRATOR)).status,
      403,
    );
    assert.equal((await download("/encounters/1/record")).status, 401);
  });

  it("returns 404 for an unknown encounter and one without a record", async () => {
    const unknown = await download("/encounters/99/record", DOCTOR);
    assert.equal(unknown.status, 404);
    assert.equal(unknown.message, "Encounter not found.");

    const noRecord = await download("/encounters/2/record", SALMA);
    assert.equal(noRecord.status, 404);
    assert.equal(noRecord.message, "No record uploaded.");
  });

  it("lets the owning patient download a released lab result", async () => {
    const res = await download("/lab-orders/1/result", MARIAM);

    assert.equal(res.status, 200);
    assert.equal(res.type, "application/pdf");
    assert.equal(res.disposition, 'inline; filename="cbc.pdf"');
    const pdf = assertValidPdf(res.body);
    assert.ok(pdf.includes("Test: Complete Blood Count \\(CBC\\)"));
    assert.ok(pdf.includes("Released: 2026-12-09"));
    assert.ok(pdf.includes("Result summary:"));
  });

  it("hides an unreleased result from its patient but not from a doctor", async () => {
    const asPatient = await download("/lab-orders/2/result", SALMA);
    assert.equal(asPatient.status, 404);
    assert.equal(asPatient.message, "Lab result has not been released yet.");

    const asDoctor = await download("/lab-orders/2/result", DOCTOR);
    assert.equal(asDoctor.status, 200);
    assert.ok(assertValidPdf(asDoctor.body).includes("Not released yet"));
  });

  it("applies the medical-summary access rule to lab results", async () => {
    assert.equal((await download("/lab-orders/1/result", SALMA)).status, 403);
    assert.equal(
      (await download("/lab-orders/1/result", RECEPTIONIST)).status,
      403,
    );
    assert.equal(
      (await download("/lab-orders/1/result", ADMINISTRATOR)).status,
      403,
    );
    assert.equal((await download("/lab-orders/1/result")).status, 401);
  });

  it("returns 404 for an unknown lab order and one without a result", async () => {
    const unknown = await download("/lab-orders/99/result", DOCTOR);
    assert.equal(unknown.status, 404);
    assert.equal(unknown.message, "Lab order not found.");

    const noResult = await download("/lab-orders/3/result", DOCTOR);
    assert.equal(noResult.status, 404);
    assert.equal(noResult.message, "No result uploaded.");
  });
});
