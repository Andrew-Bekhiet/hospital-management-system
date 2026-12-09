import { Router } from "express";
import { requireAnyPermission } from "../../middleware/authorize.js";

export function createNotificationsRouter({ authenticate, controller }) {
  const router = Router();
  const readOwn = requireAnyPermission("notifications.read_own");

  router.get("/notifications", authenticate, readOwn, controller.list);
  router.patch(
    "/notifications/:id/read",
    authenticate,
    readOwn,
    controller.markRead,
  );

  return router;
}
