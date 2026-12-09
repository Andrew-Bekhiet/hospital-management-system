import { Router } from "express";
import { requireAnyPermission } from "../../middleware/authorize.js";

export function createPatientsRouter({
  authenticate,
  authenticateTokenOnly,
  controller,
}) {
  const router = Router();

  router.post(
    "/patients/register",
    authenticateTokenOnly,
    controller.registerSelf,
  );

  router.get(
    "/patients/me",
    authenticate,
    requireAnyPermission("patients.read_own"),
    controller.getMyProfile,
  );

  router.patch(
    "/patients/me",
    authenticate,
    requireAnyPermission("patients.update_own"),
    controller.updateMyProfile,
  );

  router.get(
    "/patients",
    authenticate,
    requireAnyPermission("patients.read"),
    controller.searchPatients,
  );

  router.post(
    "/patients",
    authenticate,
    requireAnyPermission("patients.manage"),
    controller.registerWalkIn,
  );

  router.get(
    "/patients/:id",
    authenticate,
    requireAnyPermission("patients.read", "patients.read_own"),
    controller.getPatientById,
  );

  router.get(
    "/patients/:id/medical",
    authenticate,
    requireAnyPermission("encounters.read", "encounters.read_own"),
    controller.getMedicalSummary,
  );

  return router;
}
