import { Router } from "express";
import { requireAnyPermission } from "../../middleware/authorize.js";

export function createStatisticsRouter({ authenticate, controller }) {
  const router = Router();

  router.get(
    "/admin/statistics",
    authenticate,
    requireAnyPermission("statistics.read"),
    controller.dashboard,
  );

  return router;
}
