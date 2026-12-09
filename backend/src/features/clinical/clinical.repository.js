const ENCOUNTER_SELECT = `
  SELECT e.id, e.patient_id, e.doctor_id, e.appointment_id,
         e.visit_date::text AS visit_date, e.record_file_name,
         e.record_content_type, e.record_storage_key,
         du.full_name AS doctor_name
  FROM encounters e
  JOIN doctors d ON d.id = e.doctor_id
  JOIN staff s ON s.id = d.staff_id
  JOIN users du ON du.id = s.user_id
`;

const LAB_ORDER_SELECT = `
  SELECT lo.id, lo.encounter_id, lo.lab_test_id, lo.ordered_at,
         lo.status, e.patient_id, e.doctor_id, lt.name AS test_name,
         du.full_name AS doctor_name, lr.id AS result_id,
         lr.uploaded_by_user_id, lr.uploaded_at, lr.released_by_doctor_id,
         lr.released_at, lr.result_file_name, lr.result_storage_key
  FROM lab_orders lo
  JOIN encounters e ON e.id = lo.encounter_id
  JOIN lab_tests lt ON lt.id = lo.lab_test_id
  JOIN doctors d ON d.id = e.doctor_id
  JOIN staff s ON s.id = d.staff_id
  JOIN users du ON du.id = s.user_id
  LEFT JOIN lab_results lr ON lr.lab_order_id = lo.id
`;

export function createClinicalRepository(db) {
  return {
    async findAppointmentById(id, client = db) {
      const result = await client.query(
        "SELECT id, patient_id, doctor_id, status FROM appointments WHERE id = $1",
        [id],
      );
      return result.rows[0] ?? null;
    },

    async insertEncounter(
      { patientId, doctorId, appointmentId, visitDate, fileName, storageKey },
      client = db,
    ) {
      const result = await client.query(
        `INSERT INTO encounters (
           patient_id, doctor_id, appointment_id, visit_date,
           record_file_name, record_content_type, record_storage_key,
           record_uploaded_at
         )
         VALUES ($1, $2, $3, $4::date, $5, 'application/pdf', $6, now())
         RETURNING id`,
        [patientId, doctorId, appointmentId, visitDate, fileName, storageKey],
      );
      return Number(result.rows[0].id);
    },

    async findEncounterById(id, client = db) {
      const result = await client.query(`${ENCOUNTER_SELECT} WHERE e.id = $1`, [
        id,
      ]);
      return result.rows[0] ?? null;
    },

    async insertPrescription({ encounterId, prescribedOn }, client = db) {
      const result = await client.query(
        `INSERT INTO prescriptions (encounter_id, prescribed_on)
         VALUES ($1, $2::date)
         RETURNING id`,
        [encounterId, prescribedOn],
      );
      return Number(result.rows[0].id);
    },

    async insertPrescriptionItems(prescriptionId, items, client = db) {
      for (const item of items) {
        await client.query(
          `INSERT INTO prescription_items
             (prescription_id, medication, dosage, instructions)
           VALUES ($1, $2, $3, $4)`,
          [prescriptionId, item.medication, item.dosage, item.instructions],
        );
      }
    },

    async findLabTestById(id, client = db) {
      const result = await client.query(
        "SELECT id, code, name, is_active FROM lab_tests WHERE id = $1",
        [id],
      );
      return result.rows[0] ?? null;
    },

    async listLabTests(client = db) {
      const result = await client.query(
        `SELECT id, code, name
         FROM lab_tests
         WHERE is_active = true
         ORDER BY name ASC`,
      );
      return result.rows;
    },

    async insertLabOrder({ encounterId, labTestId }, client = db) {
      const result = await client.query(
        `INSERT INTO lab_orders (encounter_id, lab_test_id)
         VALUES ($1, $2)
         RETURNING id`,
        [encounterId, labTestId],
      );
      return Number(result.rows[0].id);
    },

    async listLabOrders({ status, doctorId }, client = db) {
      const conditions = [];
      const params = [];
      if (status) {
        params.push(status);
        conditions.push(`lo.status = $${params.length}`);
      }
      if (doctorId) {
        params.push(doctorId);
        conditions.push(`e.doctor_id = $${params.length}`);
      }
      const where = conditions.length
        ? `WHERE ${conditions.join(" AND ")}`
        : "";
      const result = await client.query(
        `${LAB_ORDER_SELECT} ${where} ORDER BY lo.ordered_at ASC, lo.id ASC`,
        params,
      );
      return result.rows;
    },

    async findLabOrderById(id, client = db, { forUpdate = false } = {}) {
      const lock = forUpdate ? "FOR UPDATE OF lo" : "";
      const result = await client.query(
        `${LAB_ORDER_SELECT} WHERE lo.id = $1 ${lock}`,
        [id],
      );
      return result.rows[0] ?? null;
    },

    async updateLabOrderStatus({ id, status }, client = db) {
      const result = await client.query(
        `UPDATE lab_orders
         SET status = $2, updated_at = now()
         WHERE id = $1
         RETURNING id, status`,
        [id, status],
      );
      return result.rows[0] ?? null;
    },

    async insertLabResult(
      { labOrderId, userId, fileName, storageKey },
      client = db,
    ) {
      const result = await client.query(
        `INSERT INTO lab_results (
           lab_order_id, uploaded_by_user_id, result_file_name,
           result_content_type, result_storage_key
         )
         VALUES ($1, $2, $3, 'application/pdf', $4)
         RETURNING id, uploaded_at`,
        [labOrderId, userId, fileName, storageKey],
      );
      return result.rows[0];
    },

    async releaseLabResult({ labOrderId, doctorId }, client = db) {
      const result = await client.query(
        `UPDATE lab_results
         SET released_by_doctor_id = $2, released_at = now(), updated_at = now()
         WHERE lab_order_id = $1 AND released_at IS NULL
         RETURNING released_at`,
        [labOrderId, doctorId],
      );
      return result.rows[0] ?? null;
    },

    async findEncounterRecordById(id, client = db) {
      const result = await client.query(`${ENCOUNTER_SELECT} WHERE e.id = $1`, [
        id,
      ]);
      return result.rows[0] ?? null;
    },

    async findLabResultByOrderId(id, client = db) {
      const result = await client.query(
        `${LAB_ORDER_SELECT} WHERE lo.id = $1`,
        [id],
      );
      return result.rows[0] ?? null;
    },
  };
}
