const EMPLOYEE_SELECT = `
  SELECT
    u.id,
    u.firebase_uid,
    u.email,
    u.full_name,
    u.phone,
    u.gender,
    u.is_active,
    r.code AS role,
    s.id AS staff_id,
    s.staff_number,
    s.job_title,
    s.hired_on::text AS hired_on,
    s.department_id,
    dep.code AS department_code,
    dep.name AS department_name,
    d.id AS doctor_id,
    d.specialty,
    d.license_number
  FROM users u
  JOIN roles r ON r.id = u.role_id
  JOIN staff s ON s.user_id = u.id
  LEFT JOIN departments dep ON dep.id = s.department_id
  LEFT JOIN doctors d ON d.staff_id = s.id
`;

export function createEmployeesRepository(db) {
  return {
    async listEmployees(filters, client = db) {
      const conditions = [];
      const params = [];

      if (filters.role) {
        params.push(filters.role);
        conditions.push(`r.code = $${params.length}`);
      }
      if (filters.isActive !== null) {
        params.push(filters.isActive);
        conditions.push(`u.is_active = $${params.length}`);
      }
      if (filters.q) {
        params.push(`%${filters.q}%`);
        conditions.push(
          `(u.full_name ILIKE $${params.length}
            OR u.email ILIKE $${params.length}
            OR u.phone ILIKE $${params.length}
            OR s.staff_number ILIKE $${params.length})`,
        );
      }

      const where = conditions.length
        ? `WHERE ${conditions.join(" AND ")}`
        : "";
      const result = await client.query(
        `${EMPLOYEE_SELECT} ${where} ORDER BY u.full_name ASC, u.id ASC`,
        params,
      );
      return result.rows;
    },

    async findEmployeeById(userId, client = db) {
      const result = await client.query(`${EMPLOYEE_SELECT} WHERE u.id = $1`, [
        userId,
      ]);
      return result.rows[0] ?? null;
    },

    async findUserByEmail(email, client = db) {
      const result = await client.query(
        "SELECT id, email FROM users WHERE email = $1",
        [email],
      );
      return result.rows[0] ?? null;
    },

    async findRoleByCode(code, client = db) {
      const result = await client.query(
        "SELECT id, code FROM roles WHERE code = $1",
        [code],
      );
      return result.rows[0] ?? null;
    },

    async findDepartmentById(departmentId, client = db) {
      const result = await client.query(
        "SELECT id, code, name, is_active FROM departments WHERE id = $1",
        [departmentId],
      );
      return result.rows[0] ?? null;
    },

    async insertUser(user, client = db) {
      const result = await client.query(
        `INSERT INTO users (firebase_uid, email, full_name, phone, gender, role_id)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id`,
        [
          user.firebaseUid,
          user.email,
          user.name,
          user.phone,
          user.gender,
          user.roleId,
        ],
      );
      return Number(result.rows[0].id);
    },

    async getNextStaffSequence(client = db) {
      const result = await client.query(
        "SELECT COALESCE(MAX(id), 0)::int + 1001 AS next_seq FROM staff",
      );
      return Number(result.rows[0].next_seq);
    },

    async tryInsertStaff(staff, client = db) {
      const result = await client.query(
        `INSERT INTO staff (user_id, staff_number, department_id, job_title, hired_on)
         VALUES ($1, $2, $3, $4, $5::date)
         ON CONFLICT (staff_number) DO NOTHING
         RETURNING id`,
        [
          staff.userId,
          staff.staffNumber,
          staff.departmentId,
          staff.jobTitle,
          staff.hiredOn,
        ],
      );
      return result.rows[0] ? Number(result.rows[0].id) : null;
    },

    async insertDoctor(doctor, client = db) {
      const result = await client.query(
        `INSERT INTO doctors (staff_id, specialty, license_number)
         VALUES ($1, $2, $3)
         RETURNING id`,
        [doctor.staffId, doctor.specialty, doctor.licenseNumber],
      );
      return Number(result.rows[0].id);
    },

    async findDoctorByStaffId(staffId, client = db) {
      const result = await client.query(
        "SELECT id FROM doctors WHERE staff_id = $1",
        [staffId],
      );
      return result.rows[0] ?? null;
    },

    async setUserActive(userId, isActive, client = db) {
      await client.query(
        "UPDATE users SET is_active = $2, updated_at = now() WHERE id = $1",
        [userId, isActive],
      );
    },

    async setUserRole(userId, roleId, client = db) {
      await client.query(
        "UPDATE users SET role_id = $2, updated_at = now() WHERE id = $1",
        [userId, roleId],
      );
    },
  };
}
