import { Router } from "express";
import { requireAnyPermission } from "../../middleware/authorize.js";

export function createQueueRouter({ authenticate, controller }) {
  const router = Router();

  router.post(
    "/appointments/:id/check-in",
    authenticate,
    requireAnyPermission("queue.manage"),
    controller.checkIn,
  );

  router.post(
    "/queue/check-in",
    authenticate,
    requireAnyPermission("queue.manage"),
    controller.checkIn,
  );

  router.get(
    "/patients/me/queue-ticket",
    authenticate,
    requireAnyPermission("queue.read_own"),
    controller.getMyQueueTicket,
  );

  router.get(
    "/queue",
    authenticate,
    requireAnyPermission("queue.manage", "queue.read_own"),
    controller.listQueue,
  );

  router.patch(
    "/queue/:id/status",
    authenticate,
    requireAnyPermission("queue.manage"),
    controller.updateQueueStatus,
  );

  return router;
}
