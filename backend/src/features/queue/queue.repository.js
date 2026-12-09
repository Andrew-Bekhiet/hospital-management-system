const QUEUE_SELECT = `
  SELECT
    q.id,
    q.appointment_id,
    q.patient_id,
    q.doctor_id,
    q.queue_date::text AS queue_date,
    q.queue_number,
    q.status,
    q.checked_in_at,
    q.called_at,
    q.completed_at,
    pu.full_name AS patient_name,
    p.patient_number,
    du.full_name AS doctor_name,
    d.specialty AS doctor_specialty,
    COALESCE((
      SELECT MIN(s.slot_minutes)
      FROM schedules s
      WHERE s.doctor_id = q.doctor_id AND s.is_active = true
    ), 15) AS slot_minutes,
    (
      SELECT COUNT(*)::int
      FROM queue_entries ahead
      WHERE ahead.doctor_id = q.doctor_id
        AND ahead.queue_date = q.queue_date
        AND ahead.status = 'waiting'
        AND ahead.queue_number < q.queue_number
    ) AS ahead_count
  FROM queue_entries q
  JOIN patients p ON p.id = q.patient_id
  JOIN users pu ON pu.id = p.user_id
  JOIN doctors d ON d.id = q.doctor_id
  JOIN staff st ON st.id = d.staff_id
  JOIN users du ON du.id = st.user_id
`;

export function createQueueRepository(db) {
  return {
    async findById(id, client = db) {
      const res = await client.query(`${QUEUE_SELECT} WHERE q.id = $1`, [id]);
      return res.rows[0] ?? null;
    },

    async findByAppointmentId(appointmentId, client = db) {
      const res = await client.query(
        `${QUEUE_SELECT} WHERE q.appointment_id = $1`,
        [appointmentId],
      );
      return res.rows[0] ?? null;
    },

    async findActiveTicketForPatient({ patientId, queueDate }, client = db) {
      const sql = `
        ${QUEUE_SELECT}
        WHERE q.patient_id = $1
          AND q.queue_date = $2::date
          AND q.status IN ('waiting', 'skipped', 'called')
        ORDER BY q.checked_in_at DESC
        LIMIT 1
      `;
      const res = await client.query(sql, [patientId, queueDate]);
      return res.rows[0] ?? null;
    },

    async listQueue(filters, client = db) {
      const conditions = ["q.queue_date = $1::date"];
      const params = [filters.queueDate];

      if (filters.doctorId) {
        params.push(filters.doctorId);
        conditions.push(`q.doctor_id = $${params.length}`);
      }
      if (filters.patientId) {
        params.push(filters.patientId);
        conditions.push(`q.patient_id = $${params.length}`);
      }
      if (filters.status) {
        params.push(filters.status);
        conditions.push(`q.status = $${params.length}`);
      }

      const sql = `
        ${QUEUE_SELECT}
        WHERE ${conditions.join(" AND ")}
        ORDER BY q.doctor_id ASC, q.queue_number ASC
      `;
      const res = await client.query(sql, params);
      return res.rows;
    },

    async getNextQueueNumber({ doctorId, queueDate }, client = db) {
      const sql = `
        SELECT COALESCE(MAX(queue_number), 0)::int + 1 AS next_number
        FROM queue_entries
        WHERE doctor_id = $1 AND queue_date = $2::date
      `;
      const res = await client.query(sql, [doctorId, queueDate]);
      return Number(res.rows[0].next_number);
    },

    async insertQueueEntry(entry, client = db) {
      const sql = `
        INSERT INTO queue_entries
          (appointment_id, patient_id, doctor_id, queue_date, queue_number, status)
        VALUES ($1, $2, $3, $4::date, $5, 'waiting')
        RETURNING id
      `;
      const res = await client.query(sql, [
        entry.appointmentId ?? null,
        entry.patientId,
        entry.doctorId,
        entry.queueDate,
        entry.queueNumber,
      ]);
      return Number(res.rows[0].id);
    },

    async updateQueueStatus({ id, status }, client = db) {
      const sql = `
        UPDATE queue_entries
        SET status = $2,
            called_at = CASE WHEN $2 = 'called' AND called_at IS NULL THEN now() ELSE called_at END,
            completed_at = CASE WHEN $2 = 'completed' AND completed_at IS NULL THEN now() ELSE completed_at END,
            updated_at = now()
        WHERE id = $1
      `;
      await client.query(sql, [id, status]);
    },
  };
}
