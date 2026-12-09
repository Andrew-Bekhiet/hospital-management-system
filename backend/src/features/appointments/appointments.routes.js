import { Router } from "express";
import { requireAnyPermission } from "../../middleware/authorize.js";

export function createAppointmentsRouter({ authenticate, controller }) {
  const router = Router();

  router.get(
    "/doctors/:doctorId/slots",
    authenticate,
    requireAnyPermission("doctors.read", "schedules.read"),
    controller.getAvailableSlots,
  );

  router.get(
    "/patients/me/appointments/upcoming",
    authenticate,
    requireAnyPermission("appointments.read_own"),
    controller.getUpcomingForPatient,
  );

  router.get(
    "/appointments",
    authenticate,
    requireAnyPermission("appointments.read_all", "appointments.read_own"),
    controller.listSchedule,
  );

  router.post(
    "/appointments",
    authenticate,
    requireAnyPermission("appointments.create"),
    controller.bookAppointment,
  );

  router.patch(
    "/appointments/:id/reschedule",
    authenticate,
    requireAnyPermission(
      "appointments.reschedule_any",
      "appointments.reschedule_own",
    ),
    controller.rescheduleAppointment,
  );

  router.patch(
    "/appointments/:id/status",
    authenticate,
    requireAnyPermission(
      "appointments.update_status_any",
      "appointments.update_status_own",
      "appointments.cancel_any",
      "appointments.cancel_own",
    ),
    controller.updateStatus,
  );

  router.delete(
    "/appointments/:id",
    authenticate,
    requireAnyPermission("appointments.cancel_any", "appointments.cancel_own"),
    controller.cancelAppointment,
  );

  return router;
}
