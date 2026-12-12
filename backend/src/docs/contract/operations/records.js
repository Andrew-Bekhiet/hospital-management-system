const PDF_NOTES = [
  'Responds with `Content-Type: application/pdf` and `Content-Disposition: inline; filename="<stored file name>"`.',
  "There is no file storage yet: the PDF is generated from the database row and its contents are fictional demo data.",
];

export const recordOperations = {
  "GET /encounters/{id}/record": {
    status: "implemented",
    operationId: "downloadEncounterRecord",
    auth: "permission",
    mode: "any",
    permissions: ["encounters.read", "encounters.read_own"],
    scope: "Own record, or any patient for a doctor",
    request: null,
    response: { status: 200, body: null },
    errors: [400, 403, 404],
    errorMessages: { 404: "No record uploaded." },
    notes: [
      "Same access rule as `GET /patients/{id}/medical`: the patient who owns the encounter, or any doctor.",
      "`404` with `Encounter not found.` for an unknown id, and `No record uploaded.` when the encounter has no record file.",
      ...PDF_NOTES,
    ],
  },
  "GET /lab-orders/{id}/result": {
    status: "implemented",
    operationId: "downloadLabResult",
    auth: "permission",
    mode: "any",
    permissions: ["encounters.read", "encounters.read_own"],
    scope: "Own released results, or any uploaded result for a doctor",
    request: null,
    response: { status: 200, body: null },
    errors: [400, 403, 404],
    errorMessages: { 404: "Lab result has not been released yet." },
    notes: [
      "Same access rule as `GET /patients/{id}/medical`: the patient who owns the order, or any doctor.",
      "A patient downloads only a released result; until then the patient gets `404` with `Lab result has not been released yet.`, matching the medical summary, which hides unreleased results.",
      "A doctor downloads any uploaded result, released or not. `404` with `No result uploaded.` before the lab uploads one, and `Lab order not found.` for an unknown id.",
      ...PDF_NOTES,
    ],
  },
};
