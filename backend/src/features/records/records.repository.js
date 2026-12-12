const PEOPLE_JOINS = `
  JOIN patients p ON p.id = e.patient_id
  JOIN users pu ON pu.id = p.user_id
  JOIN doctors d ON d.id = e.doctor_id
  JOIN staff s ON s.id = d.staff_id
  JOIN users du ON du.id = s.user_id
  LEFT JOIN departments dep ON dep.id = s.department_id
`;

export function createRecordsRepository(db) {
  return {
    async findEncounterRecord(encounterId, client = db) {
      const sql = `
        SELECT e.id, e.patient_id, e.visit_date::text AS visit_date,
               e.record_file_name,
               p.patient_number, pu.full_name AS patient_name,
               du.full_name AS doctor_name, dep.name AS department_name
        FROM encounters e
        ${PEOPLE_JOINS}
        WHERE e.id = $1
      `;
      const res = await client.query(sql, [encounterId]);
      return res.rows[0] ?? null;
    },

    async findLabResultDocument(labOrderId, client = db) {
      const sql = `
        SELECT lo.id, e.patient_id, lt.code AS test_code, lt.name AS test_name,
               (lo.ordered_at AT TIME ZONE 'Africa/Cairo')::date::text AS ordered_on,
               lr.id AS result_id, lr.result_file_name,
               (lr.released_at AT TIME ZONE 'Africa/Cairo')::date::text AS released_on,
               p.patient_number, pu.full_name AS patient_name,
               du.full_name AS doctor_name, dep.name AS department_name
        FROM lab_orders lo
        JOIN lab_tests lt ON lt.id = lo.lab_test_id
        JOIN encounters e ON e.id = lo.encounter_id
        ${PEOPLE_JOINS}
        LEFT JOIN lab_results lr ON lr.lab_order_id = lo.id
        WHERE lo.id = $1
      `;
      const res = await client.query(sql, [labOrderId]);
      return res.rows[0] ?? null;
    },
  };
}
