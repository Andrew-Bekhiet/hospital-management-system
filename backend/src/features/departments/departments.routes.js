import { Router } from "express";
import { requireAnyPermission } from "../../middleware/authorize.js";

export function createDepartmentsRouter({ authenticate, controller }) {
  const router = Router();

  router.get(
    "/departments",
    authenticate,
    requireAnyPermission("doctors.read", "departments.manage", "patients.read"),
    controller.listDepartments,
  );

  router.get(
    "/departments/:id",
    authenticate,
    requireAnyPermission("doctors.read", "departments.manage", "patients.read"),
    controller.getDepartmentById,
  );

  router.post(
    "/departments",
    authenticate,
    requireAnyPermission("departments.manage"),
    controller.createDepartment,
  );

  router.patch(
    "/departments/:id",
    authenticate,
    requireAnyPermission("departments.manage"),
    controller.updateDepartment,
  );

  return router;
}
