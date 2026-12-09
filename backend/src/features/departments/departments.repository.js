export function createDepartmentsRepository(db) {
  return {
    async list({ includeInactive = false }, client = db) {
      const where = includeInactive ? "" : "WHERE is_active = true";
      const sql = `
        SELECT id, code, name, description, phone, is_active
        FROM departments
        ${where}
        ORDER BY name ASC
      `;
      const res = await client.query(sql);
      return res.rows;
    },

    async findById(id, client = db) {
      const res = await client.query(
        "SELECT id, code, name, description, phone, is_active FROM departments WHERE id = $1",
        [id],
      );
      return res.rows[0] ?? null;
    },

    async insert({ code, name, description, phone }, client = db) {
      const sql = `
        INSERT INTO departments (code, name, description, phone)
        VALUES ($1, $2, $3, $4)
        RETURNING id, code, name, description, phone, is_active
      `;
      const res = await client.query(sql, [
        code,
        name,
        description ?? null,
        phone ?? null,
      ]);
      return res.rows[0];
    },

    async update({ id, fields }, client = db) {
      const sql = `
        UPDATE departments
        SET name = COALESCE($2, name),
            description = COALESCE($3, description),
            phone = COALESCE($4, phone),
            is_active = COALESCE($5, is_active),
            updated_at = now()
        WHERE id = $1
        RETURNING id, code, name, description, phone, is_active
      `;
      const res = await client.query(sql, [
        id,
        fields.name ?? null,
        fields.description ?? null,
        fields.phone ?? null,
        fields.isActive ?? null,
      ]);
      return res.rows[0] ?? null;
    },
  };
}
