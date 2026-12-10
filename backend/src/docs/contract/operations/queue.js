import { queueEntry, queueTicket } from "../examples.js";

const walkInEntry = {
  ...queueEntry,
  id: 2,
  appointment_id: null,
  queue_number: 2,
  patient: { id: 2, name: "Salma Fathy", patient_number: "P-1002" },
};

export const queueOperations = {
  "POST /appointments/{id}/check-in": {
    operationId: "checkInAppointment",
    status: "implemented",
    auth: "permission",
    mode: "any",
    permissions: ["queue.manage"],
    scope: "Any appointment",
    request: null,
    response: { status: 201, body: queueEntry },
    errors: [400, 404, 409],
    errorMessages: {
      409: "Appointment is already checked in.",
    },
    notes: [
      "The appointment must still be `scheduled`; check-in creates the dated queue entry and assigns the next queue number for that doctor and date.",
    ],
  },
  "POST /queue/check-in": {
    operationId: "checkInWalkIn",
    status: "implemented",
    auth: "permission",
    mode: "any",
    permissions: ["queue.manage"],
    scope: "Any patient",
    request: { patient_id: 2, doctor_id: 1 },
    response: { status: 201, body: walkInEntry },
    errors: [400, 404, 409],
    notes: [
      "Send `appointment_id`, or `patient_id` and `doctor_id` for a walk-in without an appointment.",
      "The queue date is today in `Africa/Cairo`.",
    ],
  },
  "GET /patients/me/queue-ticket": {
    operationId: "getMyQueueTicket",
    status: "implemented",
    auth: "permission",
    mode: "any",
    permissions: ["queue.read_own"],
    scope: "Own ticket",
    request: null,
    response: { status: 200, body: queueTicket },
    errors: [403],
    notes: [
      "Returns the caller's active ticket for today, or `204 No Content` when there is none.",
      "A doctor token has no patient profile and receives 403; doctor queue access is through `GET /queue`.",
    ],
  },
  "GET /queue": {
    operationId: "listQueue",
    status: "implemented",
    auth: "permission",
    mode: "any",
    permissions: ["queue.manage", "queue.read_own"],
    scope: "Own doctor/patient queue, or all queues for a receptionist",
    request: null,
    response: {
      status: 200,
      body: {
        queue_date: "2026-12-14",
        timezone: "Africa/Cairo",
        entries: [queueEntry],
      },
    },
    errors: [400, 403],
    notes: [
      "`date` defaults to today in `Africa/Cairo`. Receptionists may filter by `doctor_id`, `patient_id`, and `status`.",
      "A patient token is scoped to its own entries; a doctor token to its own queue.",
    ],
  },
  "PATCH /queue/{id}/status": {
    operationId: "updateQueueStatus",
    status: "implemented",
    auth: "permission",
    mode: "any",
    permissions: ["queue.manage"],
    scope: "Any queue entry",
    request: { status: "called" },
    response: {
      status: 200,
      body: {
        ...queueEntry,
        status: "called",
        position: 0,
        ahead_count: 1,
        estimated_wait_minutes: 0,
        called_at: "2026-12-14T07:05:00.000Z",
      },
    },
    errors: [400, 404, 409],
    errorMessages: {
      409: "Queue status cannot change from 'completed'.",
    },
    notes: [
      "Allowed moves: `waiting` to `called`, `skipped`, or `cancelled`; `skipped` to `waiting` or `cancelled`; `called` to `completed` or `skipped`.",
      "`position` is 0 for the called patient, 1 for the next waiting patient, and null for finished entries.",
    ],
  },
};
