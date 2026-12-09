import { Router } from "express";
import { requireAnyPermission } from "../../middleware/authorize.js";

export function createDoctorsRouter({ authenticate, controller }) {
  const router = Router();

  router.get(
    "/doctors",
    authenticate,
    requireAnyPermission("doctors.read"),
    controller.listDoctors,
  );

  router.get(
    "/doctors/:id",
    authenticate,
    requireAnyPermission("doctors.read"),
    controller.getDoctorById,
  );

  router.get(
    "/doctors/:id/schedule",
    authenticate,
    requireAnyPermission("schedules.read", "doctors.read"),
    controller.getDoctorSchedule,
  );

  router.post(
    "/doctors/:id/schedules",
    authenticate,
    requireAnyPermission("schedules.manage"),
    controller.addDoctorSchedule,
  );

  router.delete(
    "/doctors/:id/schedules/:scheduleId",
    authenticate,
    requireAnyPermission("schedules.manage"),
    controller.removeDoctorSchedule,
  );

  return router;
}
