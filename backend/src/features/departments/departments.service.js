import { isPgError, PG_UNIQUE_VIOLATION } from "../../db/errors.js";
import { AppError } from "../../middleware/error_handler.js";

function toDepartmentDto(row) {
  return {
    id: Number(row.id),
    code: row.code,
    name: row.name,
    description: row.description ?? null,
    phone: row.phone ?? null,
    is_active: Boolean(row.is_active),
  };
}

function mapDuplicateDepartmentError(error) {
  if (!isPgError(error, PG_UNIQUE_VIOLATION)) throw error;
  throw new AppError(
    409,
    "A department with this code or name already exists.",
  );
}

export function createDepartmentsService({ repo }) {
  return {
    async listDepartments({ includeInactive }) {
      const rows = await repo.list({ includeInactive });
      return rows.map(toDepartmentDto);
    },

    async getDepartmentById(id) {
      const row = await repo.findById(id);
      if (!row) throw new AppError(404, "Department not found.");
      return toDepartmentDto(row);
    },

    async createDepartment(input) {
      try {
        const created = await repo.insert(input);
        return toDepartmentDto(created);
      } catch (error) {
        mapDuplicateDepartmentError(error);
      }
    },

    async updateDepartment({ id, fields }) {
      try {
        const updated = await repo.update({ id, fields });
        if (!updated) throw new AppError(404, "Department not found.");
        return toDepartmentDto(updated);
      } catch (error) {
        mapDuplicateDepartmentError(error);
      }
    },
  };
}
