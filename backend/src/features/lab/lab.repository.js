const LAB_ORDER_SELECT = `
  SELECT
    lo.id,
    lo.encounter_id,
    lo.ordered_at,
    lo.status,
    lt.code AS lab_test_code,
    lt.name AS lab_test_name,
    e.patient_id,
    e.doctor_id,
    pu.id AS patient_user_id,
    pu.full_name AS patient_name,
    lr.id AS result_id,
    lr.uploaded_at,
    lr.released_at
  FROM lab_orders lo
  JOIN lab_tests lt ON lt.id = lo.lab_test_id
  JOIN encounters e ON e.id = lo.encounter_id
  JOIN patients p ON p.id = e.patient_id
  JOIN users pu ON pu.id = p.user_id
  LEFT JOIN lab_results lr ON lr.lab_order_id = lo.id
`;

export function createLabRepository(db) {
  return {
    async findOrderById(labOrderId, client = db) {
      const result = await client.query(
        `${LAB_ORDER_SELECT} WHERE lo.id = $1`,
        [labOrderId],
      );
      return result.rows[0] ?? null;
    },

    async releaseResult({ labOrderId, doctorId, releasedAt }, client = db) {
      const result = await client.query(
        `UPDATE lab_results
         SET released_by_doctor_id = $2,
             released_at = $3,
             updated_at = now()
         WHERE lab_order_id = $1
           AND released_at IS NULL
         RETURNING id`,
        [labOrderId, doctorId, releasedAt],
      );
      if (!result.rows[0]) return false;

      await client.query(
        `UPDATE lab_orders
         SET status = 'released', updated_at = now()
         WHERE id = $1`,
        [labOrderId],
      );
      return true;
    },
  };
}
