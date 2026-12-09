function findDoctor(state, doctorId) {
  const doctor = state.doctors.find((item) => item.id === doctorId);
  const staff = state.staff.find((item) => item.id === doctor?.staff_id);
  const user = state.users.find((item) => item.id === staff?.user_id);
  return { doctor, user };
}

function hydrateEncounter(state, encounter) {
  const { user } = findDoctor(state, encounter.doctor_id);
  return { ...encounter, doctor_name: user.full_name };
}

function resultFields(state, orderId) {
  const result = state.labResults.find((item) => item.lab_order_id === orderId);
  if (!result) {
    return {
      result_id: null,
      uploaded_by_user_id: null,
      uploaded_at: null,
      released_by_doctor_id: null,
      released_at: null,
      result_file_name: null,
      result_storage_key: null,
    };
  }
  return {
    result_id: result.id,
    uploaded_by_user_id: result.uploaded_by_user_id,
    uploaded_at: result.uploaded_at,
    released_by_doctor_id: result.released_by_doctor_id,
    released_at: result.released_at,
    result_file_name: result.result_file_name,
    result_storage_key: result.result_storage_key,
  };
}

function hydrateLabOrder(state, order) {
  const encounter = state.encounters.find(
    (item) => item.id === order.encounter_id,
  );
  const test = state.labTests.find((item) => item.id === order.lab_test_id);
  const { user } = findDoctor(state, encounter.doctor_id);
  return {
    id: order.id,
    encounter_id: order.encounter_id,
    lab_test_id: order.lab_test_id,
    ordered_at: order.ordered_at,
    status: order.status,
    patient_id: encounter.patient_id,
    doctor_id: encounter.doctor_id,
    test_name: test.name,
    doctor_name: user.full_name,
    ...resultFields(state, order.id),
  };
}

function uniqueConflict(constraint) {
  const error = new Error(`unique_violation: ${constraint}`);
  error.code = "23505";
  error.constraint = constraint;
  return error;
}

export function buildClinicalHandlers(state) {
  return [
    [
      (sql) =>
        sql.includes("FROM appointments") && sql.includes("WHERE id = $1"),
      (_sql, [id]) => ({
        rows: state.appointments.filter((item) => item.id === id),
      }),
    ],
    [
      (sql) => sql.includes("INSERT INTO encounters"),
      (
        _sql,
        [patientId, doctorId, appointmentId, visitDate, fileName, storageKey],
      ) => {
        if (
          appointmentId &&
          state.encounters.some((item) => item.appointment_id === appointmentId)
        ) {
          throw uniqueConflict("encounters_appointment_id_key");
        }
        const encounter = {
          id: state.nextEncounterId++,
          patient_id: patientId,
          doctor_id: doctorId,
          appointment_id: appointmentId,
          visit_date: visitDate,
          record_file_name: fileName,
          record_content_type: "application/pdf",
          record_storage_key: storageKey,
        };
        state.encounters.push(encounter);
        return { rows: [{ id: encounter.id }] };
      },
    ],
    [
      (sql) =>
        sql.includes("FROM encounters e") && sql.includes("WHERE e.id = $1"),
      (_sql, [id]) => {
        const encounter = state.encounters.find((item) => item.id === id);
        return {
          rows: encounter ? [hydrateEncounter(state, encounter)] : [],
        };
      },
    ],
    [
      (sql) => sql.includes("INSERT INTO prescriptions (encounter_id"),
      (_sql, [encounterId, prescribedOn]) => {
        const prescription = {
          id: state.nextPrescriptionId++,
          encounter_id: encounterId,
          prescribed_on: prescribedOn,
          items: [],
        };
        state.prescriptions.push(prescription);
        return { rows: [{ id: prescription.id }] };
      },
    ],
    [
      (sql) => sql.includes("INSERT INTO prescription_items"),
      (_sql, [prescriptionId, medication, dosage, instructions]) => {
        const prescription = state.prescriptions.find(
          (item) => item.id === prescriptionId,
        );
        prescription.items.push({ medication, dosage, instructions });
        return { rows: [] };
      },
    ],
    [
      (sql) => sql.includes("FROM lab_tests WHERE id = $1"),
      (_sql, [id]) => ({
        rows: state.labTests.filter((item) => item.id === id),
      }),
    ],
    [
      (sql) =>
        sql.includes("FROM lab_tests") &&
        sql.includes("WHERE is_active = true"),
      () => ({
        rows: state.labTests
          .filter((item) => item.is_active)
          .sort((a, b) => a.name.localeCompare(b.name)),
      }),
    ],
    [
      (sql) => sql.includes("INSERT INTO lab_orders"),
      (_sql, [encounterId, labTestId]) => {
        const order = {
          id: state.nextLabOrderId++,
          encounter_id: encounterId,
          lab_test_id: labTestId,
          ordered_at: new Date().toISOString(),
          status: "pending",
        };
        state.labOrders.push(order);
        return { rows: [{ id: order.id }] };
      },
    ],
    [
      (sql) =>
        sql.includes("FROM lab_orders lo") && sql.includes("WHERE lo.id = $1"),
      (_sql, [id]) => {
        const order = state.labOrders.find((item) => item.id === id);
        return { rows: order ? [hydrateLabOrder(state, order)] : [] };
      },
    ],
    [
      (sql) =>
        sql.includes("FROM lab_orders lo") &&
        sql.includes("ORDER BY lo.ordered_at ASC"),
      (sql, params) => {
        let rows = state.labOrders.map((item) => hydrateLabOrder(state, item));
        const statusMatch = /lo\.status = \$(\d+)/.exec(sql);
        const doctorMatch = /e\.doctor_id = \$(\d+)/.exec(sql);
        if (statusMatch) {
          const status = params[Number(statusMatch[1]) - 1];
          rows = rows.filter((item) => item.status === status);
        }
        if (doctorMatch) {
          const doctorId = params[Number(doctorMatch[1]) - 1];
          rows = rows.filter((item) => item.doctor_id === doctorId);
        }
        return { rows };
      },
    ],
    [
      (sql) =>
        sql.includes("UPDATE lab_orders") && sql.includes("SET status = $2"),
      (_sql, [id, status]) => {
        const order = state.labOrders.find((item) => item.id === id);
        if (!order) return { rows: [] };
        order.status = status;
        return { rows: [{ id, status }] };
      },
    ],
    [
      (sql) => sql.includes("INSERT INTO lab_results"),
      (_sql, [labOrderId, userId, fileName, storageKey]) => {
        if (state.labResults.some((item) => item.lab_order_id === labOrderId)) {
          throw uniqueConflict("lab_results_lab_order_id_key");
        }
        const result = {
          id: state.nextLabResultId++,
          lab_order_id: labOrderId,
          uploaded_by_user_id: userId,
          uploaded_at: new Date().toISOString(),
          released_by_doctor_id: null,
          released_at: null,
          result_file_name: fileName,
          result_storage_key: storageKey,
        };
        state.labResults.push(result);
        return { rows: [{ id: result.id, uploaded_at: result.uploaded_at }] };
      },
    ],
    [
      (sql) => sql.includes("UPDATE lab_results"),
      (_sql, [labOrderId, doctorId]) => {
        const result = state.labResults.find(
          (item) => item.lab_order_id === labOrderId,
        );
        if (!result || result.released_at) return { rows: [] };
        result.released_by_doctor_id = doctorId;
        result.released_at = new Date().toISOString();
        return { rows: [{ released_at: result.released_at }] };
      },
    ],
  ];
}
