import { renderPdf } from "../../utils/pdf_document.js";

const HOSPITAL_NAME = "Balshifa Hospital";
const FICTIONAL_NOTICE =
  "Fictional demo document generated from the hospital record.";

function patientLine(row) {
  return `Patient: ${row.patient_name} (${row.patient_number})`;
}

function departmentLine(row) {
  return `Department: ${row.department_name ?? "Not assigned"}`;
}

export function renderEncounterRecordPdf(row) {
  return renderPdf({
    title: `${HOSPITAL_NAME} - Visit record`,
    lines: [
      patientLine(row),
      `Visit date: ${row.visit_date}`,
      `Doctor: ${row.doctor_name}`,
      departmentLine(row),
      "",
      FICTIONAL_NOTICE,
    ],
  });
}

export function renderLabResultPdf(row) {
  return renderPdf({
    title: `${HOSPITAL_NAME} - Lab result`,
    lines: [
      patientLine(row),
      `Test: ${row.test_name} (${row.test_code})`,
      `Ordered: ${row.ordered_on}`,
      `Released: ${row.released_on ?? "Not released yet"}`,
      `Ordering doctor: ${row.doctor_name}`,
      departmentLine(row),
      "",
      "Result summary: All values within the normal reference range.",
      FICTIONAL_NOTICE,
    ],
  });
}
