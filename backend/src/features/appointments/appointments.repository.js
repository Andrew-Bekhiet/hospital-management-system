const APPOINTMENT_SELECT = `
  SELECT
    a.id,
    a.patient_id,
    a.doctor_id,
    a.starts_at,
    a.ends_at,
    a.status AS db_status,
    a.reason,
    a.created_at,
    a.updated_at,
    du.full_name AS doctor_name,
    d.specialty AS doctor_specialty,
    dept.name AS department_name,
    pu.full_name AS patient_name,
    pu.id AS patient_user_id,
    p.patient_number,
    q.id AS queue_entry_id,
    q.queue_number,
    q.queue_date,
    q.status AS queue_status
  FROM appointments a
  JOIN doctors d ON d.id = a.doctor_id
  JOIN staff s ON s.id = d.staff_id
  JOIN users du ON du.id = s.user_id
  LEFT JOIN departments dept ON dept.id = s.department_id
  JOIN patients p ON p.id = a.patient_id
  JOIN users pu ON pu.id = p.user_id
  LEFT JOIN queue_entries q ON q.appointment_id = a.id
`;

export function createAppointmentsRepository(db) {
  return {
    async findDoctorById(doctorId, client = db) {
      const sql = `
        SELECT d.id, du.full_name AS name, d.specialty, du.is_active
        FROM doctors d
        JOIN staff s ON s.id = d.staff_id
        JOIN users du ON du.id = s.user_id
        WHERE d.id = $1
      `;
      const res = await client.query(sql, [doctorId]);
      return res.rows[0] ?? null;
    },

    async findPatientById(patientId, client = db) {
      const sql = `
        SELECT p.id, p.patient_number, u.full_name AS name, u.is_active
        FROM patients p
        JOIN users u ON u.id = p.user_id
        WHERE p.id = $1
      `;
      const res = await client.query(sql, [patientId]);
      return res.rows[0] ?? null;
    },

    async findActiveSchedulesForDay(
      { doctorId, dayOfWeek, date },
      client = db,
    ) {
      const sql = `
        SELECT id, doctor_id, day_of_week, start_time::text, end_time::text,
               slot_minutes, valid_from::text, valid_to::text
        FROM schedules
        WHERE doctor_id = $1
          AND is_active = true
          AND day_of_week = $2
          AND valid_from <= $3::date
          AND (valid_to IS NULL OR valid_to >= $3::date)
        ORDER BY start_time ASC
      `;
      const res = await client.query(sql, [doctorId, dayOfWeek, date]);
      return res.rows;
    },

    async findScheduledAppointmentsInRange(
      { doctorId, rangeStart, rangeEnd, excludeId = null },
      client = db,
    ) {
      const sql = `
        SELECT id, starts_at, ends_at
        FROM appointments
        WHERE doctor_id = $1
          AND status = 'scheduled'
          AND starts_at < $3
          AND ends_at > $2
          AND ($4::bigint IS NULL OR id <> $4)
        ORDER BY starts_at ASC
      `;
      const res = await client.query(sql, [
        doctorId,
        rangeStart,
        rangeEnd,
        excludeId,
      ]);
      return res.rows;
    },

    async insertAppointment(
      { patientId, doctorId, startsAt, endsAt, reason },
      client = db,
    ) {
      const sql = `
        INSERT INTO appointments (patient_id, doctor_id, starts_at, ends_at, status, reason)
        VALUES ($1, $2, $3, $4, 'scheduled', $5)
        RETURNING id
      `;
      const res = await client.query(sql, [
        patientId,
        doctorId,
        startsAt,
        endsAt,
        reason ?? null,
      ]);
      return Number(res.rows[0].id);
    },

    async findAppointmentById(appointmentId, client = db) {
      const res = await client.query(`${APPOINTMENT_SELECT} WHERE a.id = $1`, [
        appointmentId,
      ]);
      return res.rows[0] ?? null;
    },

    async findUpcomingForPatient(patientId, fromTime, client = db) {
      const sql = `
        ${APPOINTMENT_SELECT}
        WHERE a.patient_id = $1
          AND a.status = 'scheduled'
          AND a.ends_at >= $2
        ORDER BY a.starts_at ASC
      `;
      const res = await client.query(sql, [patientId, fromTime]);
      return res.rows;
    },

    async listAppointments(filters, client = db) {
      const conditions = [];
      const params = [];

      if (filters.rangeStart) {
        params.push(filters.rangeStart);
        conditions.push(`a.ends_at > $${params.length}`);
      }
      if (filters.rangeEnd) {
        params.push(filters.rangeEnd);
        conditions.push(`a.starts_at < $${params.length}`);
      }
      if (filters.doctorId) {
        params.push(filters.doctorId);
        conditions.push(`a.doctor_id = $${params.length}`);
      }
      if (filters.patientId) {
        params.push(filters.patientId);
        conditions.push(`a.patient_id = $${params.length}`);
      }

      const where = conditions.length
        ? `WHERE ${conditions.join(" AND ")}`
        : "";
      const sql = `${APPOINTMENT_SELECT} ${where} ORDER BY a.starts_at ASC`;
      const res = await client.query(sql, params);
      return res.rows;
    },

    async updateAppointmentTimes({ id, startsAt, endsAt }, client = db) {
      const sql = `
        UPDATE appointments
        SET starts_at = $2, ends_at = $3, updated_at = now()
        WHERE id = $1
      `;
      await client.query(sql, [id, startsAt, endsAt]);
    },

    async updateAppointmentStatus({ id, status }, client = db) {
      const sql = `
        UPDATE appointments
        SET status = $2, updated_at = now()
        WHERE id = $1
      `;
      await client.query(sql, [id, status]);
    },

    async syncQueueStatusForAppointment(
      { appointmentId, queueStatus },
      client = db,
    ) {
      const sql = `
        UPDATE queue_entries
        SET status = $2,
            called_at = CASE WHEN $2 = 'called' AND called_at IS NULL THEN now() ELSE called_at END,
            completed_at = CASE WHEN $2 = 'completed' AND completed_at IS NULL THEN now() ELSE completed_at END,
            updated_at = now()
        WHERE appointment_id = $1
          AND status IN ('waiting', 'skipped', 'called')
      `;
      await client.query(sql, [appointmentId, queueStatus]);
    },
  };
}
