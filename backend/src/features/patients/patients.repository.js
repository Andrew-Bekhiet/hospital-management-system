const PATIENT_SELECT = `
  SELECT
    p.id,
    p.user_id,
    p.patient_number,
    p.date_of_birth::text AS date_of_birth,
    p.address,
    p.emergency_contact_name,
    p.emergency_contact_relationship,
    p.emergency_contact_phone,
    u.full_name AS name,
    u.email,
    u.phone,
    u.gender,
    u.is_active
  FROM patients p
  JOIN users u ON u.id = p.user_id
`;

export function createPatientsRepository(db) {
  return {
    async findById(patientId, client = db) {
      const res = await client.query(`${PATIENT_SELECT} WHERE p.id = $1`, [
        patientId,
      ]);
      return res.rows[0] ?? null;
    },

    async findUserByFirebaseUid(firebaseUid, client = db) {
      const res = await client.query(
        "SELECT id, email FROM users WHERE firebase_uid = $1",
        [firebaseUid],
      );
      return res.rows[0] ?? null;
    },

    async findRoleIdByCode(roleCode, client = db) {
      const res = await client.query("SELECT id FROM roles WHERE code = $1", [
        roleCode,
      ]);
      return res.rows[0] ? Number(res.rows[0].id) : null;
    },

    async insertUser(user, client = db) {
      const sql = `
        INSERT INTO users (firebase_uid, email, full_name, phone, gender, role_id)
        VALUES ($1, lower($2), $3, $4, $5, $6)
        RETURNING id
      `;
      const res = await client.query(sql, [
        user.firebaseUid,
        user.email,
        user.name,
        user.phone,
        user.gender ?? null,
        user.roleId,
      ]);
      return Number(res.rows[0].id);
    },

    async getNextPatientSequence(client = db) {
      const res = await client.query(
        "SELECT COALESCE(MAX(id), 0)::int + 1001 AS next_seq FROM patients",
      );
      return Number(res.rows[0].next_seq);
    },

    async insertPatient(patient, client = db) {
      const sql = `
        INSERT INTO patients (
          user_id, patient_number, date_of_birth, address,
          emergency_contact_name, emergency_contact_relationship, emergency_contact_phone
        )
        VALUES ($1, $2, $3::date, $4, $5, $6, $7)
        ON CONFLICT (patient_number) DO NOTHING
        RETURNING id
      `;
      const res = await client.query(sql, [
        patient.userId,
        patient.patientNumber,
        patient.dateOfBirth ?? null,
        patient.address ?? null,
        patient.emergencyContact.name,
        patient.emergencyContact.relationship,
        patient.emergencyContact.phone,
      ]);
      return res.rows[0] ? Number(res.rows[0].id) : null;
    },

    async searchPatients({ q, gender }, client = db) {
      const conditions = ["u.is_active = true"];
      const params = [];

      if (q) {
        params.push(`%${q}%`);
        const idx = params.length;
        conditions.push(
          `(p.patient_number ILIKE $${idx} OR u.full_name ILIKE $${idx} OR u.phone ILIKE $${idx} OR p.id::text = $${idx + 1})`,
        );
        params.push(q);
      }
      if (gender) {
        params.push(gender);
        conditions.push(`u.gender = $${params.length}`);
      }

      const sql = `${PATIENT_SELECT} WHERE ${conditions.join(" AND ")} ORDER BY p.id ASC`;
      const res = await client.query(sql, params);
      return res.rows;
    },

    async updatePersonalProfile({ patientId, userId, fields }, client = db) {
      await client.query(
        `UPDATE users
         SET full_name = $2, phone = $3, gender = COALESCE($4, gender), updated_at = now()
         WHERE id = $1`,
        [userId, fields.name, fields.phone, fields.gender ?? null],
      );
      await client.query(
        `UPDATE patients
         SET date_of_birth = COALESCE($2::date, date_of_birth),
             address = $3,
             emergency_contact_name = $4,
             emergency_contact_relationship = $5,
             emergency_contact_phone = $6,
             updated_at = now()
         WHERE id = $1`,
        [
          patientId,
          fields.dateOfBirth ?? null,
          fields.address,
          fields.emergencyContact.name,
          fields.emergencyContact.relationship,
          fields.emergencyContact.phone,
        ],
      );
    },

    async listEncountersForPatient(patientId, client = db) {
      const sql = `
        SELECT e.id, e.visit_date::text AS visit_date, e.doctor_id,
               du.full_name AS doctor_name, e.record_file_name
        FROM encounters e
        JOIN doctors d ON d.id = e.doctor_id
        JOIN staff s ON s.id = d.staff_id
        JOIN users du ON du.id = s.user_id
        WHERE e.patient_id = $1
        ORDER BY e.visit_date DESC
      `;
      const res = await client.query(sql, [patientId]);
      return res.rows;
    },

    async listPrescriptionsForPatient(patientId, client = db) {
      const sql = `
        SELECT pr.id, pr.prescribed_on::text AS prescribed_on, e.doctor_id,
               du.full_name AS doctor_name,
               COALESCE(json_agg(json_build_object(
                 'medication', pi.medication,
                 'dosage', pi.dosage,
                 'instructions', pi.instructions
               ) ORDER BY pi.id) FILTER (WHERE pi.id IS NOT NULL), '[]') AS items
        FROM prescriptions pr
        JOIN encounters e ON e.id = pr.encounter_id
        JOIN doctors d ON d.id = e.doctor_id
        JOIN staff s ON s.id = d.staff_id
        JOIN users du ON du.id = s.user_id
        LEFT JOIN prescription_items pi ON pi.prescription_id = pr.id
        WHERE e.patient_id = $1
        GROUP BY pr.id, e.doctor_id, du.full_name
        ORDER BY pr.prescribed_on DESC
      `;
      const res = await client.query(sql, [patientId]);
      return res.rows;
    },

    async listLabOrdersForPatient(patientId, client = db) {
      const sql = `
        SELECT lo.id, lt.name AS test_name,
               (lo.ordered_at AT TIME ZONE 'Africa/Cairo')::date::text AS ordered_on,
               lo.status, e.doctor_id, du.full_name AS doctor_name,
               lr.released_at,
               (lr.released_at AT TIME ZONE 'Africa/Cairo')::date::text AS released_on,
               lr.result_file_name
        FROM lab_orders lo
        JOIN encounters e ON e.id = lo.encounter_id
        JOIN lab_tests lt ON lt.id = lo.lab_test_id
        JOIN doctors d ON d.id = e.doctor_id
        JOIN staff s ON s.id = d.staff_id
        JOIN users du ON du.id = s.user_id
        LEFT JOIN lab_results lr ON lr.lab_order_id = lo.id
        WHERE e.patient_id = $1
        ORDER BY lo.ordered_at DESC
      `;
      const res = await client.query(sql, [patientId]);
      return res.rows;
    },
  };
}
