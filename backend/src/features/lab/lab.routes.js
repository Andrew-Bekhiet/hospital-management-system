import { Router } from "express";
import { requireAnyPermission } from "../../middleware/authorize.js";

export function createLabRouter({ authenticate, controller }) {
  const router = Router();
  const release = requireAnyPermission("lab_results.release");

  router.post(
    "/lab-orders/:id/release",
    authenticate,
    release,
    controller.release,
  );

  return router;
}
