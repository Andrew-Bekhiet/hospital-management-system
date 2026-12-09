import { AppError } from "../../middleware/error_handler.js";
import { withTransaction } from "../../db/pool.js";
import { isPgError, PG_UNIQUE_VIOLATION } from "../../db/errors.js";
import {
  DEFAULT_TIMEZONE,
  getLocalDateParts,
  todayInTimezone,
} from "../../utils/cairo_time.js";
import { mapQueueTicketStatus } from "../appointments/status_mapper.js";

const QUEUE_TRANSITIONS = {
  waiting: new Set(["called", "skipped", "cancelled"]),
  skipped: new Set(["waiting", "cancelled"]),
  called: new Set(["completed", "skipped"]),
  completed: new Set(),
  cancelled: new Set(),
};

function computePosition(row) {
  if (row.status === "called") return 0;
  if (row.status === "waiting") return Number(row.ahead_count ?? 0) + 1;
  return null;
}

function toQueueEntryDto(row) {
  const aheadCount = Number(row.ahead_count ?? 0);
  const slotMinutes = Number(row.slot_minutes ?? 15);
  return {
    id: Number(row.id),
    appointment_id: row.appointment_id ? Number(row.appointment_id) : null,
    queue_date: row.queue_date,
    queue_number: Number(row.queue_number),
    status: row.status,
    position: computePosition(row),
    ahead_count: aheadCount,
    estimated_wait_minutes:
      row.status === "waiting" ? aheadCount * slotMinutes : 0,
    doctor: {
      id: Number(row.doctor_id),
      name: row.doctor_name,
      specialty: row.doctor_specialty,
    },
    patient: {
      id: Number(row.patient_id),
      name: row.patient_name,
      patient_number: row.patient_number,
    },
    checked_in_at: new Date(row.checked_in_at).toISOString(),
    called_at: row.called_at ? new Date(row.called_at).toISOString() : null,
    completed_at: row.completed_at
      ? new Date(row.completed_at).toISOString()
      : null,
  };
}

function toMobileTicketDto(row) {
  const aheadCount = Number(row.ahead_count ?? 0);
  const slotMinutes = Number(row.slot_minutes ?? 15);
  return {
    id: Number(row.id),
    queue_number: Number(row.queue_number),
    status: mapQueueTicketStatus(row.status),
    position: computePosition(row),
    estimated_wait_minutes:
      row.status === "waiting" ? aheadCount * slotMinutes : 0,
    doctor_name: row.doctor_name,
  };
}

async function resolveAppointmentCheckIn(
  { appointmentsRepo, queueRepo, appointmentId, timeZone },
  client,
) {
  const appointment = await appointmentsRepo.findAppointmentById(
    appointmentId,
    client,
  );
  if (!appointment) throw new AppError(404, "Appointment not found.");
  if (appointment.db_status !== "scheduled") {
    throw new AppError(
      409,
      `Cannot check in an appointment with status '${appointment.db_status}'.`,
    );
  }
  const existing = await queueRepo.findByAppointmentId(appointmentId, client);
  if (existing) throw new AppError(409, "Appointment is already checked in.");

  return {
    appointmentId: Number(appointment.id),
    patientId: Number(appointment.patient_id),
    doctorId: Number(appointment.doctor_id),
    queueDate: getLocalDateParts(new Date(appointment.starts_at), timeZone)
      .dateString,
  };
}

async function resolveWalkInCheckIn(
  { appointmentsRepo, input, timeZone },
  client,
) {
  if (!input.patientId || !input.doctorId) {
    throw new AppError(
      400,
      "Provide appointment_id, or both patient_id and doctor_id for a walk-in.",
    );
  }
  const doctor = await appointmentsRepo.findDoctorById(input.doctorId, client);
  if (!doctor || !doctor.is_active)
    throw new AppError(404, "Doctor not found.");
  const patient = await appointmentsRepo.findPatientById(
    input.patientId,
    client,
  );
  if (!patient || !patient.is_active)
    throw new AppError(404, "Patient not found.");

  return {
    appointmentId: null,
    patientId: input.patientId,
    doctorId: input.doctorId,
    queueDate: todayInTimezone(timeZone),
  };
}

async function resolveCheckInTarget(
  { appointmentsRepo, queueRepo, input, timeZone },
  client,
) {
  if (input.appointmentId) {
    return resolveAppointmentCheckIn(
      {
        appointmentsRepo,
        queueRepo,
        appointmentId: input.appointmentId,
        timeZone,
      },
      client,
    );
  }
  return resolveWalkInCheckIn({ appointmentsRepo, input, timeZone }, client);
}

async function insertWithRetry(queueRepo, target, client) {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const queueNumber = await queueRepo.getNextQueueNumber(
      { doctorId: target.doctorId, queueDate: target.queueDate },
      client,
    );
    try {
      return await queueRepo.insertQueueEntry(
        { ...target, queueNumber },
        client,
      );
    } catch (error) {
      if (!isPgError(error, PG_UNIQUE_VIOLATION)) throw error;
      if (error.constraint === "queue_entries_appointment_id_key") {
        throw new AppError(409, "Appointment is already checked in.");
      }
      if (attempt === 2) throw error;
    }
  }
  throw new AppError(409, "Could not assign queue number; please retry.");
}

function resolveQueueFilters(user, query) {
  if (user.permissions.has("queue.manage")) {
    return {
      doctorId: query.doctorId ?? null,
      patientId: query.patientId ?? null,
    };
  }
  if (user.role === "doctor" && user.doctorId) {
    return { doctorId: user.doctorId, patientId: null };
  }
  if (user.role === "patient" && user.patientId) {
    return { doctorId: query.doctorId ?? null, patientId: user.patientId };
  }
  throw new AppError(403, "You do not have permission to view the queue.");
}

export function createQueueService({
  db,
  queueRepo,
  appointmentsRepo,
  timeZone = DEFAULT_TIMEZONE,
}) {
  return {
    async checkIn(input) {
      const entryId = await withTransaction(db, async (client) => {
        const target = await resolveCheckInTarget(
          { appointmentsRepo, queueRepo, input, timeZone },
          client,
        );
        return insertWithRetry(queueRepo, target, client);
      });

      const created = await queueRepo.findById(entryId);
      return toQueueEntryDto(created);
    },

    async getMyQueueTicket(user) {
      if (!user.patientId) {
        throw new AppError(403, "Authenticated user has no patient profile.");
      }
      const row = await queueRepo.findActiveTicketForPatient({
        patientId: user.patientId,
        queueDate: todayInTimezone(timeZone),
      });
      return row ? toMobileTicketDto(row) : null;
    },

    async listQueue({ user, dateStr, doctorId, patientId, status }) {
      const queueDate = dateStr ?? todayInTimezone(timeZone);
      const scoped = resolveQueueFilters(user, { doctorId, patientId });
      const rows = await queueRepo.listQueue({
        queueDate,
        doctorId: scoped.doctorId,
        patientId: scoped.patientId,
        status: status ?? null,
      });
      return {
        queue_date: queueDate,
        timezone: timeZone,
        entries: rows.map(toQueueEntryDto),
      };
    },

    async updateQueueStatus({ entryId, nextStatus }) {
      const allowed = QUEUE_TRANSITIONS[nextStatus];
      if (!allowed) {
        throw new AppError(400, `Unsupported queue status: '${nextStatus}'.`);
      }

      await withTransaction(db, async (client) => {
        const entry = await queueRepo.findById(entryId, client);
        if (!entry) {
          throw new AppError(404, "Queue entry not found.");
        }
        const validNext = QUEUE_TRANSITIONS[entry.status];
        if (!validNext || !validNext.has(nextStatus)) {
          throw new AppError(
            409,
            `Cannot transition queue entry from '${entry.status}' to '${nextStatus}'.`,
          );
        }

        await queueRepo.updateQueueStatus(
          { id: entryId, status: nextStatus },
          client,
        );
        if (nextStatus === "completed" && entry.appointment_id) {
          await appointmentsRepo.updateAppointmentStatus(
            { id: Number(entry.appointment_id), status: "completed" },
            client,
          );
        }
      });

      const updated = await queueRepo.findById(entryId);
      return toQueueEntryDto(updated);
    },
  };
}
