const DOCTOR_SELECT = `
  SELECT
    d.id,
    d.specialty,
    d.license_number,
    u.full_name AS name,
    u.email,
    u.phone,
    u.gender,
    u.is_active,
    dept.id AS department_id,
    dept.code AS department_code,
    dept.name AS department_name
  FROM doctors d
  JOIN staff s ON s.id = d.staff_id
  JOIN users u ON u.id = s.user_id
  LEFT JOIN departments dept ON dept.id = s.department_id
`;

export function createDoctorsRepository(db) {
  return {
    async listDoctors(filters, client = db) {
      const conditions = ["u.is_active = true"];
      const params = [];

      if (filters.departmentId) {
        params.push(filters.departmentId);
        conditions.push(`s.department_id = $${params.length}`);
      }
      if (filters.specialty) {
        params.push(`%${filters.specialty}%`);
        conditions.push(`d.specialty ILIKE $${params.length}`);
      }
      if (filters.gender) {
        params.push(filters.gender);
        conditions.push(`u.gender = $${params.length}`);
      }
      if (filters.q) {
        params.push(`%${filters.q}%`);
        conditions.push(
          `(u.full_name ILIKE $${params.length} OR d.specialty ILIKE $${params.length})`,
        );
      }

      const sql = `${DOCTOR_SELECT} WHERE ${conditions.join(" AND ")} ORDER BY u.full_name ASC`;
      const res = await client.query(sql, params);
      return res.rows;
    },

    async findDoctorById(doctorId, client = db) {
      const res = await client.query(`${DOCTOR_SELECT} WHERE d.id = $1`, [
        doctorId,
      ]);
      return res.rows[0] ?? null;
    },

    async listSchedulesForDoctors(doctorIds, client = db) {
      if (doctorIds.length === 0) return [];
      const sql = `
        SELECT id, doctor_id, day_of_week, start_time::text AS start_time,
               end_time::text AS end_time, slot_minutes,
               valid_from::text AS valid_from, valid_to::text AS valid_to, is_active
        FROM schedules
        WHERE doctor_id = ANY($1::bigint[])
          AND is_active = true
        ORDER BY doctor_id ASC, day_of_week ASC, start_time ASC
      `;
      const res = await client.query(sql, [doctorIds]);
      return res.rows;
    },

    async listSchedulesForDoctor(doctorId, client = db) {
      const sql = `
        SELECT id, doctor_id, day_of_week, start_time::text AS start_time,
               end_time::text AS end_time, slot_minutes,
               valid_from::text AS valid_from, valid_to::text AS valid_to, is_active
        FROM schedules
        WHERE doctor_id = $1 AND is_active = true
        ORDER BY day_of_week ASC, start_time ASC
      `;
      const res = await client.query(sql, [doctorId]);
      return res.rows;
    },

    async insertSchedule(schedule, client = db) {
      const sql = `
        INSERT INTO schedules
          (doctor_id, day_of_week, start_time, end_time, slot_minutes, valid_from, valid_to)
        VALUES ($1, $2, $3::time, $4::time, $5, $6::date, $7::date)
        RETURNING id, doctor_id, day_of_week, start_time::text AS start_time,
                  end_time::text AS end_time, slot_minutes,
                  valid_from::text AS valid_from, valid_to::text AS valid_to, is_active
      `;
      const res = await client.query(sql, [
        schedule.doctorId,
        schedule.dayOfWeek,
        schedule.startTime,
        schedule.endTime,
        schedule.slotMinutes,
        schedule.validFrom,
        schedule.validTo ?? null,
      ]);
      return res.rows[0];
    },

    async deactivateSchedule({ doctorId, scheduleId }, client = db) {
      const sql = `
        UPDATE schedules
        SET is_active = false, updated_at = now()
        WHERE id = $1 AND doctor_id = $2 AND is_active = true
        RETURNING id
      `;
      const res = await client.query(sql, [scheduleId, doctorId]);
      return Boolean(res.rows[0]);
    },
  };
}
