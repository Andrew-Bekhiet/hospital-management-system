import { appointment, appointmentSchedule, slots } from "../examples.js";

const rescheduled = {
  ...appointment,
  starts_at: "2026-12-14T08:00:00.000Z",
  ends_at: "2026-12-14T08:30:00.000Z",
};

const completed = {
  ...appointment,
  status: "completed",
  queue_number: 1,
  queue_status: "completed",
};

export const appointmentOperations = {
  "GET /doctors/{doctorId}/slots": {
    operationId: "listAvailableSlots",
    status: "implemented",
    auth: "permission",
    mode: "any",
    permissions: ["doctors.read", "schedules.read"],
    scope: "All active doctors",
    request: null,
    response: { status: 200, body: slots },
    errors: [400, 404],
    notes: [
      "`date` defaults to today in `Africa/Cairo`. Booked and past slots are omitted.",
    ],
  },
  "GET /patients/me/appointments/upcoming": {
    operationId: "listMyUpcomingAppointments",
    status: "implemented",
    auth: "permission",
    mode: "any",
    permissions: ["appointments.read_own"],
    scope: "Own appointments",
    request: null,
    response: { status: 200, body: [appointment] },
    errors: [403],
    notes: [
      "Returns a bare array ordered by start time. A doctor token has no patient profile and receives 403; doctors use `GET /appointments`.",
    ],
  },
  "GET /appointments": {
    operationId: "listAppointments",
    status: "implemented",
    auth: "permission",
    mode: "any",
    permissions: ["appointments.read_all", "appointments.read_own"],
    scope:
      "Own appointments, the doctor's own appointments, or all appointments",
    request: null,
    response: { status: 200, body: appointmentSchedule },
    errors: [400, 403],
    notes: [
      "`view` is `daily` (default) or `weekly`; `date` defaults to today in `Africa/Cairo`.",
      "A patient token is always scoped to its own `patient_id`; a doctor token to its own `doctor_id`; receptionists and administrators see every appointment and may filter by `doctor_id`, `patient_id`, and `status`.",
    ],
  },
  "POST /appointments": {
    operationId: "bookAppointment",
    status: "implemented",
    auth: "permission",
    mode: "any",
    permissions: ["appointments.create"],
    scope: "Self as a patient, or any patient for a receptionist",
    request: {
      doctor_id: 1,
      patient_id: 1,
      starts_at: "2026-12-14T09:00:00+02:00",
      reason: "Follow-up",
    },
    response: { status: 201, body: appointment },
    errors: [400, 403, 404, 409, 422],
    errorMessages: {
      409: "This slot was just booked. Please choose another time.",
      422: "Requested time does not match an available doctor schedule slot.",
    },
    notes: [
      "A patient token ignores `patient_id` and books for itself; a receptionist must send `patient_id`.",
      "`starts_at` must be an ISO 8601 timestamp inside an available schedule slot. The duration comes from `slot_minutes`.",
      "The database exclusion constraint rejects overlapping appointments, so concurrent bookings cannot double-book a doctor.",
    ],
  },
  "PATCH /appointments/{id}/reschedule": {
    operationId: "rescheduleAppointment",
    status: "implemented",
    auth: "permission",
    mode: "any",
    permissions: ["appointments.reschedule_any", "appointments.reschedule_own"],
    scope: "Own appointment, or any appointment for a receptionist",
    request: { starts_at: "2026-12-14T10:00:00+02:00" },
    response: { status: 200, body: rescheduled },
    errors: [400, 403, 404, 409, 422],
    errorMessages: {
      409: "Cannot reschedule an appointment with status 'completed', 'cancelled', or 'no_show'.",
    },
    notes: [
      "The new time must be an available slot for the same doctor. The appointment keeps its queue link.",
    ],
  },
  "PATCH /appointments/{id}/status": {
    operationId: "updateAppointmentStatus",
    status: "implemented",
    auth: "permission",
    mode: "any",
    permissions: [
      "appointments.update_status_any",
      "appointments.update_status_own",
      "appointments.cancel_any",
      "appointments.cancel_own",
    ],
    scope:
      "Own doctor appointment, own patient appointment, or any appointment",
    request: { status: "completed" },
    response: { status: 200, body: completed },
    errors: [400, 403, 404, 409],
    notes: [
      "Target statuses are `in_progress`, `completed`, `cancelled`, and `no_show`.",
      "`in_progress` requires a checked-in queue entry. `cancelled` requires a cancel permission; the other targets require an update-status permission.",
      "Patients can only cancel their own appointment. Doctors can set the clinical outcome of their own appointments. Receptionists can update any appointment.",
    ],
  },
  "DELETE /appointments/{id}": {
    operationId: "cancelAppointment",
    status: "implemented",
    auth: "permission",
    mode: "any",
    permissions: ["appointments.cancel_any", "appointments.cancel_own"],
    scope: "Own appointment, or any appointment for a receptionist",
    request: null,
    response: { status: 204, body: null },
    errors: [403, 404, 409],
    errorMessages: { 409: "Appointment is already cancelled." },
    notes: [
      "Cancelling frees the doctor's slot and marks the linked queue entry `cancelled`.",
    ],
  },
};
