import { Router } from "express";
import {
  requireAllPermissions,
  requireAnyPermission,
} from "../../middleware/authorize.js";

export function createEmployeesRouter({ authenticate, controller }) {
  const router = Router();
  const manage = requireAllPermissions("users.manage", "staff.manage");

  router.get(
    "/admin/employees",
    authenticate,
    requireAnyPermission("users.manage"),
    controller.list,
  );
  router.post("/admin/employees", authenticate, manage, controller.create);
  router.patch("/admin/employees/:id", authenticate, manage, controller.update);

  return router;
}
