import { hydrateDoctor } from "./fake_records.js";

function peopleOf(state, encounter) {
  const patient = state.patients.find((p) => p.id === encounter.patient_id);
  const patientUser = state.users.find((u) => u.id === patient.user_id);
  const doctor = hydrateDoctor(
    state,
    state.doctors.find((d) => d.id === encounter.doctor_id),
  );
  return {
    patient_id: patient.id,
    patient_number: patient.patient_number,
    patient_name: patientUser.full_name,
    doctor_name: doctor.name,
    department_name: doctor.department_name,
  };
}

function encounterRecordRow(state, encounter) {
  return {
    id: encounter.id,
    visit_date: encounter.visit_date,
    record_file_name: encounter.record_file_name,
    ...peopleOf(state, encounter),
  };
}

function labResultRow(state, order) {
  const encounter = state.encounters.find((e) => e.id === order.encounter_id);
  return {
    id: order.id,
    test_code: order.lab_test_code,
    test_name: order.lab_test_name,
    ordered_on: order.ordered_on,
    result_id: order.result_id,
    result_file_name: order.result_file_name ?? null,
    released_on: order.released_at ? order.released_at.slice(0, 10) : null,
    ...peopleOf(state, encounter),
  };
}

export function buildRecordHandlers(state) {
  return [
    [
      (s) => s.includes("FROM encounters e") && s.includes("WHERE e.id = $1"),
      (_s, [id]) => {
        const encounter = state.encounters.find((e) => e.id === id);
        return {
          rows: encounter ? [encounterRecordRow(state, encounter)] : [],
        };
      },
    ],
    [
      (s) =>
        s.includes("lr.result_file_name") && s.includes("WHERE lo.id = $1"),
      (_s, [id]) => {
        const order = state.labOrders.find((o) => o.id === id);
        return { rows: order ? [labResultRow(state, order)] : [] };
      },
    ],
  ];
}
