const DAY_FILTER = `(a.starts_at AT TIME ZONE $3)::date
  BETWEEN $1::date AND $2::date`;

export function createStatisticsRepository(db) {
  return {
    async appointmentsPerDay({ from, to, timeZone }, client = db) {
      const result = await client.query(
        `SELECT to_char(series.day, 'YYYY-MM-DD') AS date,
                COALESCE(counts.total, 0)::int AS count
         FROM generate_series($1::date, $2::date, interval '1 day') AS series(day)
         LEFT JOIN (
           SELECT (a.starts_at AT TIME ZONE $3)::date AS day,
                  count(*) AS total
           FROM appointments a
           WHERE ${DAY_FILTER}
           GROUP BY 1
         ) counts ON counts.day = series.day
         ORDER BY series.day`,
        [from, to, timeZone],
      );
      return result.rows;
    },

    async appointmentsPerDepartment({ from, to, timeZone }, client = db) {
      const result = await client.query(
        `SELECT dep.id AS department_id,
                dep.code AS department_code,
                dep.name AS department_name,
                count(a.id)::int AS count
         FROM departments dep
         LEFT JOIN staff s ON s.department_id = dep.id
         LEFT JOIN doctors d ON d.staff_id = s.id
         LEFT JOIN appointments a
           ON a.doctor_id = d.id
          AND ${DAY_FILTER}
         WHERE dep.is_active = true
         GROUP BY dep.id
         ORDER BY dep.name`,
        [from, to, timeZone],
      );
      return result.rows;
    },

    async noShows({ from, to, timeZone }, client = db) {
      const result = await client.query(
        `SELECT count(*)::int AS count
         FROM appointments a
         WHERE a.status = 'no_show'
           AND ${DAY_FILTER}`,
        [from, to, timeZone],
      );
      return result.rows[0];
    },

    async patientCount(client = db) {
      const result = await client.query(
        "SELECT count(*)::int AS count FROM patients",
      );
      return result.rows[0];
    },
  };
}
