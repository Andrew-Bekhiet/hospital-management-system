import { AppError, asyncHandler } from "../../middleware/error_handler.js";
import { parsePositiveInt } from "../../utils/validation.js";

function requireText(value, fieldName) {
  if (typeof value !== "string" || !value.trim()) {
    throw new AppError(400, `${fieldName} is required.`);
  }
  return value.trim();
}

export function createDepartmentsController(service) {
  return {
    listDepartments: asyncHandler(async (req, res) => {
      const includeInactive = req.query.include_inactive === "true";
      const departments = await service.listDepartments({ includeInactive });
      res.json({ departments });
    }),

    getDepartmentById: asyncHandler(async (req, res) => {
      const id = parsePositiveInt(req.params.id, "id");
      const department = await service.getDepartmentById(id);
      res.json(department);
    }),

    createDepartment: asyncHandler(async (req, res) => {
      const code = requireText(req.body?.code, "code").toUpperCase();
      const name = requireText(req.body?.name, "name");
      const description =
        typeof req.body?.description === "string"
          ? req.body.description.trim() || null
          : null;
      const phone =
        typeof req.body?.phone === "string"
          ? req.body.phone.trim() || null
          : null;

      const created = await service.createDepartment({
        code,
        name,
        description,
        phone,
      });
      res.status(201).json(created);
    }),

    updateDepartment: asyncHandler(async (req, res) => {
      const id = parsePositiveInt(req.params.id, "id");
      const fields = {
        name:
          typeof req.body?.name === "string"
            ? req.body.name.trim() || null
            : null,
        description:
          typeof req.body?.description === "string"
            ? req.body.description.trim()
            : null,
        phone:
          typeof req.body?.phone === "string" ? req.body.phone.trim() : null,
        isActive:
          typeof req.body?.is_active === "boolean" ? req.body.is_active : null,
      };
      const updated = await service.updateDepartment({ id, fields });
      res.json(updated);
    }),
  };
}
