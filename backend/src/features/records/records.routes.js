import { Router } from "express";
import { requireAnyPermission } from "../../middleware/authorize.js";

export function createRecordsRouter({ authenticate, controller }) {
  const router = Router();
  const readRecords = requireAnyPermission(
    "encounters.read",
    "encounters.read_own",
  );

  router.get(
    "/encounters/:id/record",
    authenticate,
    readRecords,
    controller.downloadEncounterRecord,
  );

  router.get(
    "/lab-orders/:id/result",
    authenticate,
    readRecords,
    controller.downloadLabResult,
  );

  return router;
}
