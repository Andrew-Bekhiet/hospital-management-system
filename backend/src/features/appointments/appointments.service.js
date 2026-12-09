import { AppError } from "../../middleware/error_handler.js";
import { withTransaction } from "../../db/pool.js";
import {
  DEFAULT_TIMEZONE,
  getDayRangeUtc,
  getWeekBounds,
  isoWeekdayOfDate,
  todayInTimezone,
} from "../../utils/cairo_time.js";
import {
  assertAppointmentAccess,
  resolveBookPatientId,
  resolveScopeFilters,
  runWithConflictMapping,
  toAppointmentDto,
} from "./appointment_helpers.js";
import { appointmentNotification } from "../notifications/notifications.messages.js";
import {
  generateScheduleSlots,
  resolveValidSlotEnd,
} from "./slot_calculator.js";
import {
  assertCanCancel,
  assertCanReschedule,
  resolveStatusTransition,
} from "./status_mapper.js";

export function createAppointmentsService({
  db,
  repo,
  notificationsRepo,
  timeZone = DEFAULT_TIMEZONE,
}) {
  return {
    async getAvailableSlots({ doctorId, dateStr }) {
      const doctor = await repo.findDoctorById(doctorId);
      if (!doctor || !doctor.is_active) {
        throw new AppError(404, "Doctor not found.");
      }

      const dayOfWeek = isoWeekdayOfDate(dateStr);
      const schedules = await repo.findActiveSchedulesForDay({
        doctorId,
        dayOfWeek,
        date: dateStr,
      });
      const { startUtc, endUtc } = getDayRangeUtc(dateStr, timeZone);
      const booked = await repo.findScheduledAppointmentsInRange({
        doctorId,
        rangeStart: startUtc,
        rangeEnd: endUtc,
      });

      const slots = schedules.flatMap((schedule) =>
        generateScheduleSlots({ schedule, dateStr, booked, timeZone }),
      );
      return {
        doctor_id: Number(doctor.id),
        date: dateStr,
        timezone: timeZone,
        slots,
      };
    },

    async bookAppointment({ user, doctorId, patientId, startsAt, reason }) {
      const resolvedPatientId = resolveBookPatientId(user, patientId);
      const row = await runWithConflictMapping(() =>
        withTransaction(db, async (client) => {
          const doctor = await repo.findDoctorById(doctorId, client);
          if (!doctor || !doctor.is_active)
            throw new AppError(404, "Doctor not found.");
          const patient = await repo.findPatientById(resolvedPatientId, client);
          if (!patient || !patient.is_active)
            throw new AppError(404, "Patient not found.");

          const endsAt = await resolveValidSlotEnd(
            { repo, doctorId, startsAt, timeZone },
            client,
          );
          const overlapping = await repo.findScheduledAppointmentsInRange(
            { doctorId, rangeStart: startsAt, rangeEnd: endsAt },
            client,
          );
          if (overlapping.length > 0) {
            throw new AppError(
              409,
              "This slot was just booked. Please choose another time.",
            );
          }

          const createdId = await repo.insertAppointment(
            {
              patientId: resolvedPatientId,
              doctorId,
              startsAt,
              endsAt,
              reason,
            },
            client,
          );
          const created = await repo.findAppointmentById(createdId, client);
          await notificationsRepo.insertNotification(
            appointmentNotification("booked", created, timeZone),
            client,
          );
          return created;
        }),
      );

      return toAppointmentDto(row);
    },

    async getUpcomingForPatient(user) {
      if (!user.patientId) {
        throw new AppError(403, "Authenticated user has no patient profile.");
      }
      const rows = await repo.findUpcomingForPatient(
        user.patientId,
        new Date(),
      );
      return rows.map(toAppointmentDto);
    },

    async listSchedule({ user, view, dateStr, doctorId, patientId, status }) {
      const targetDate = dateStr ?? todayInTimezone(timeZone);
      const bounds =
        view === "weekly"
          ? getWeekBounds(targetDate)
          : { startDate: targetDate, endDate: targetDate };

      const rangeStart = getDayRangeUtc(bounds.startDate, timeZone).startUtc;
      const rangeEnd = getDayRangeUtc(bounds.endDate, timeZone).endUtc;
      const scoped = resolveScopeFilters(user, { doctorId, patientId });

      const rows = await repo.listAppointments({
        rangeStart,
        rangeEnd,
        doctorId: scoped.doctorId,
        patientId: scoped.patientId,
      });

      const mapped = rows.map(toAppointmentDto);
      const filtered = status
        ? mapped.filter((item) => item.status === status)
        : mapped;

      return {
        view,
        start_date: bounds.startDate,
        end_date: bounds.endDate,
        timezone: timeZone,
        appointments: filtered,
      };
    },

    async rescheduleAppointment({ user, appointmentId, startsAt }) {
      await runWithConflictMapping(() =>
        withTransaction(db, async (client) => {
          const appointment = await repo.findAppointmentById(
            appointmentId,
            client,
          );
          if (!appointment) throw new AppError(404, "Appointment not found.");
          assertAppointmentAccess(
            user,
            appointment,
            "appointments.reschedule_any",
            "appointments.reschedule_own",
          );
          assertCanReschedule(appointment);

          const doctorId = Number(appointment.doctor_id);
          const endsAt = await resolveValidSlotEnd(
            { repo, doctorId, startsAt, timeZone },
            client,
          );
          const overlapping = await repo.findScheduledAppointmentsInRange(
            {
              doctorId,
              rangeStart: startsAt,
              rangeEnd: endsAt,
              excludeId: appointmentId,
            },
            client,
          );
          if (overlapping.length > 0) {
            throw new AppError(
              409,
              "This slot was just booked. Please choose another time.",
            );
          }

          await repo.updateAppointmentTimes(
            { id: appointmentId, startsAt, endsAt },
            client,
          );
          const updated = await repo.findAppointmentById(appointmentId, client);
          await notificationsRepo.insertNotification(
            appointmentNotification("rescheduled", updated, timeZone),
            client,
          );
        }),
      );

      const updated = await repo.findAppointmentById(appointmentId);
      return toAppointmentDto(updated);
    },

    async cancelAppointment({ user, appointmentId }) {
      await withTransaction(db, async (client) => {
        const appointment = await repo.findAppointmentById(
          appointmentId,
          client,
        );
        if (!appointment) throw new AppError(404, "Appointment not found.");
        assertAppointmentAccess(
          user,
          appointment,
          "appointments.cancel_any",
          "appointments.cancel_own",
        );
        assertCanCancel(appointment);

        await repo.updateAppointmentStatus(
          { id: appointmentId, status: "cancelled" },
          client,
        );
        await repo.syncQueueStatusForAppointment(
          { appointmentId, queueStatus: "cancelled" },
          client,
        );
        await notificationsRepo.insertNotification(
          appointmentNotification("cancelled", appointment, timeZone),
          client,
        );
      });
    },

    async updateStatus({ user, appointmentId, targetStatus }) {
      await withTransaction(db, async (client) => {
        const appointment = await repo.findAppointmentById(
          appointmentId,
          client,
        );
        if (!appointment) throw new AppError(404, "Appointment not found.");
        if (targetStatus === "cancelled") {
          assertAppointmentAccess(
            user,
            appointment,
            "appointments.cancel_any",
            "appointments.cancel_own",
          );
        } else {
          assertAppointmentAccess(
            user,
            appointment,
            "appointments.update_status_any",
            "appointments.update_status_own",
          );
        }

        const { nextDbStatus, nextQueueStatus } = resolveStatusTransition(
          appointment,
          targetStatus,
        );
        if (nextDbStatus !== appointment.db_status) {
          await repo.updateAppointmentStatus(
            { id: appointmentId, status: nextDbStatus },
            client,
          );
        }
        if (appointment.queue_entry_id && nextQueueStatus) {
          await repo.syncQueueStatusForAppointment(
            { appointmentId, queueStatus: nextQueueStatus },
            client,
          );
        }
      });

      const updated = await repo.findAppointmentById(appointmentId);
      return toAppointmentDto(updated);
    },
  };
}
