import { Router } from "express";
import { requireAnyPermission } from "../../middleware/authorize.js";
import { receivePdf } from "../../middleware/pdf_upload.js";

export function createClinicalRouter({ authenticate, controller }) {
  const router = Router();

  router.get(
    "/patients/me/encounters",
    authenticate,
    requireAnyPermission("encounters.read_own"),
    controller.listMyEncounters,
  );
  router.get(
    "/patients/me/prescriptions",
    authenticate,
    requireAnyPermission("prescriptions.read_own"),
    controller.listMyPrescriptions,
  );
  router.get(
    "/patients/me/lab-orders",
    authenticate,
    requireAnyPermission("lab_orders.read_own"),
    controller.listMyLabOrders,
  );
  router.post(
    "/encounters",
    authenticate,
    requireAnyPermission("encounters.create"),
    receivePdf,
    controller.createEncounter,
  );
  router.get(
    "/encounters/:id/record",
    authenticate,
    requireAnyPermission("encounters.read", "encounters.read_own"),
    controller.getEncounterRecord,
  );
  router.post(
    "/encounters/:id/prescriptions",
    authenticate,
    requireAnyPermission("prescriptions.create"),
    controller.createPrescription,
  );
  router.get(
    "/lab-tests",
    authenticate,
    requireAnyPermission("lab_orders.read"),
    controller.listLabTests,
  );
  router.post(
    "/encounters/:id/lab-orders",
    authenticate,
    requireAnyPermission("lab_orders.create"),
    controller.createLabOrder,
  );
  router.get(
    "/lab-orders",
    authenticate,
    requireAnyPermission("lab_orders.read"),
    controller.listLabOrders,
  );
  router.patch(
    "/lab-orders/:id/status",
    authenticate,
    requireAnyPermission("lab_orders.update_status"),
    controller.updateLabOrderStatus,
  );
  router.post(
    "/lab-orders/:id/result",
    authenticate,
    requireAnyPermission("lab_results.upload"),
    receivePdf,
    controller.uploadLabResult,
  );
  router.post(
    "/lab-orders/:id/release",
    authenticate,
    requireAnyPermission("lab_results.release"),
    controller.releaseLabOrder,
  );
  router.get(
    "/lab-orders/:id/result",
    authenticate,
    requireAnyPermission("lab_results.read", "lab_results.read_own"),
    controller.getLabResult,
  );

  return router;
}
