import { AppError } from "../../middleware/error_handler.js";

const TERMINAL_DB_STATUSES = new Set(["completed", "cancelled", "no_show"]);

export function deriveAppointmentStatus(dbStatus, queueStatus) {
  if (dbStatus === "cancelled") return "cancelled";
  if (dbStatus === "no_show") return "no_show";
  if (dbStatus === "completed") return "completed";
  if (queueStatus === "called") return "in_progress";
  if (queueStatus === "waiting" || queueStatus === "skipped") {
    return "checked_in";
  }
  return "confirmed";
}

export function mapQueueTicketStatus(queueStatus) {
  if (queueStatus === "called") return "called";
  if (queueStatus === "waiting" || queueStatus === "skipped") {
    return "waiting";
  }
  return queueStatus;
}

export function assertCanReschedule(appointment) {
  if (TERMINAL_DB_STATUSES.has(appointment.db_status)) {
    throw new AppError(
      409,
      `Cannot reschedule an appointment with status '${appointment.db_status}'.`,
    );
  }
  if (appointment.queue_status === "called") {
    throw new AppError(
      409,
      "Cannot reschedule an appointment that is already in progress.",
    );
  }
}

export function assertCanCancel(appointment) {
  const derived = deriveAppointmentStatus(
    appointment.db_status,
    appointment.queue_status,
  );
  if (derived === "cancelled") {
    throw new AppError(409, "Appointment is already cancelled.");
  }
  if (derived === "completed" || derived === "no_show") {
    throw new AppError(
      409,
      `This appointment can no longer be cancelled (${derived}).`,
    );
  }
  if (derived === "in_progress") {
    throw new AppError(
      409,
      "Cannot cancel an appointment that is already in progress.",
    );
  }
}

export function resolveStatusTransition(appointment, targetStatus) {
  const current = deriveAppointmentStatus(
    appointment.db_status,
    appointment.queue_status,
  );
  if (TERMINAL_DB_STATUSES.has(appointment.db_status)) {
    throw new AppError(
      409,
      `Cannot change appointment status from '${current}' to '${targetStatus}'.`,
    );
  }
  if (targetStatus === "cancelled") {
    assertCanCancel(appointment);
    return { nextDbStatus: "cancelled", nextQueueStatus: "cancelled" };
  }
  if (targetStatus === "no_show") {
    if (current === "in_progress") {
      throw new AppError(
        409,
        "Cannot mark an in-progress appointment as no_show.",
      );
    }
    return { nextDbStatus: "no_show", nextQueueStatus: "cancelled" };
  }
  if (targetStatus === "in_progress") {
    if (current !== "checked_in") {
      throw new AppError(
        409,
        "Appointment must be checked in before moving to in_progress.",
      );
    }
    return { nextDbStatus: "scheduled", nextQueueStatus: "called" };
  }
  if (targetStatus === "completed") {
    return { nextDbStatus: "completed", nextQueueStatus: "completed" };
  }
  throw new AppError(400, `Unsupported target status: '${targetStatus}'.`);
}
