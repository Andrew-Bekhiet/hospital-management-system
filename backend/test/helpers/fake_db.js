import {
  assertNoOverlap,
  filterAppointmentsBySql,
  hydrateAppointment,
} from "./fake_queries.js";
import { buildDirectoryHandlers } from "./fake_directory_handlers.js";
import { buildEmployeeHandlers } from "./fake_employee_handlers.js";
import { buildNotificationLabStatHandlers } from "./fake_notification_lab_stat_handlers.js";
import { buildQueueHandlers } from "./fake_queue_handlers.js";
import { buildRecordHandlers } from "./fake_record_handlers.js";
import { createFakeSeedState } from "./fake_seed.js";

function buildAppointmentHandlers(state) {
  return [
    [
      (s) =>
        s.includes("FROM users u") && s.includes("WHERE u.firebase_uid = $1"),
      (_s, [uid]) => {
        const u = state.users.find((item) => item.firebase_uid === uid);
        if (!u) return { rows: [] };
        const role = state.roles.find((r) => r.id === u.role_id).code;
        const pat = state.patients.find((p) => p.user_id === u.id);
        const st = state.staff.find((s) => s.user_id === u.id);
        const doc = st ? state.doctors.find((d) => d.staff_id === st.id) : null;
        return {
          rows: [
            {
              ...u,
              role,
              patient_id: pat?.id ?? null,
              doctor_id: doc?.id ?? null,
              permissions: state.rolePermissions[role] ?? [],
            },
          ],
        };
      },
    ],
    [
      (s) => s.includes("FROM doctors d") && s.includes("WHERE d.id = $1"),
      (_s, [id]) => {
        const doc = state.doctors.find((d) => d.id === id);
        if (!doc) return { rows: [] };
        const st = state.staff.find((s) => s.id === doc.staff_id);
        const du = state.users.find((u) => u.id === st.user_id);
        return {
          rows: [
            {
              id: doc.id,
              name: du.full_name,
              specialty: doc.specialty,
              is_active: du.is_active,
            },
          ],
        };
      },
    ],
    [
      (s) => s.includes("FROM patients p") && s.includes("WHERE p.id = $1"),
      (_s, [id]) => {
        const pat = state.patients.find((p) => p.id === id);
        if (!pat) return { rows: [] };
        const u = state.users.find((item) => item.id === pat.user_id);
        return {
          rows: [
            {
              id: pat.id,
              patient_number: pat.patient_number,
              name: u.full_name,
              is_active: u.is_active,
            },
          ],
        };
      },
    ],
    [
      (s) => /FROM schedules\s+WHERE/.test(s),
      (_s, [doctorId, dayOfWeek, date]) => ({
        rows: state.schedules
          .filter(
            (s) =>
              s.doctor_id === doctorId &&
              s.is_active &&
              s.day_of_week === dayOfWeek &&
              s.valid_from <= date &&
              (!s.valid_to || s.valid_to >= date),
          )
          .sort((a, b) => a.start_time.localeCompare(b.start_time)),
      }),
    ],
    [
      (s) =>
        s.includes("SELECT id, starts_at, ends_at") &&
        s.includes("FROM appointments"),
      (_s, [doctorId, rangeStart, rangeEnd, excludeId]) => {
        const rStart = new Date(rangeStart).getTime();
        const rEnd = new Date(rangeEnd).getTime();
        return {
          rows: state.appointments.filter(
            (a) =>
              a.doctor_id === doctorId &&
              a.status === "scheduled" &&
              new Date(a.starts_at).getTime() < rEnd &&
              new Date(a.ends_at).getTime() > rStart &&
              (excludeId === null || a.id !== excludeId),
          ),
        };
      },
    ],
    [
      (s) => s.includes("INSERT INTO appointments"),
      (_s, [patientId, doctorId, startsAt, endsAt, reason]) => {
        assertNoOverlap({ state, doctorId, startsAt, endsAt, excludeId: null });
        const id = state.nextAppointmentId++;
        const now = new Date().toISOString();
        state.appointments.push({
          id,
          patient_id: patientId,
          doctor_id: doctorId,
          starts_at: new Date(startsAt).toISOString(),
          ends_at: new Date(endsAt).toISOString(),
          status: "scheduled",
          reason,
          created_at: now,
          updated_at: now,
        });
        return { rows: [{ id }] };
      },
    ],
    [
      (s) => s.includes("FROM appointments a") && s.includes("WHERE a.id = $1"),
      (_s, [id]) => {
        const found = state.appointments.find((a) => a.id === id);
        return { rows: found ? [hydrateAppointment(state, found)] : [] };
      },
    ],
    [
      (s) => s.includes("FROM appointments a") && s.includes("a.ends_at >= $2"),
      (_s, [patientId, fromTime]) => {
        const fromMs = new Date(fromTime).getTime();
        const rows = state.appointments
          .filter(
            (a) =>
              a.patient_id === patientId &&
              a.status === "scheduled" &&
              new Date(a.ends_at).getTime() >= fromMs,
          )
          .sort((a, b) => new Date(a.starts_at) - new Date(b.starts_at))
          .map((a) => hydrateAppointment(state, a));
        return { rows };
      },
    ],
    [
      (s) => s.includes("FROM appointments a"),
      (sql, params) => ({ rows: filterAppointmentsBySql(state, sql, params) }),
    ],
    [
      (s) => s.includes("UPDATE appointments") && s.includes("starts_at = $2"),
      (_s, [id, startsAt, endsAt]) => {
        const appt = state.appointments.find((a) => a.id === id);
        assertNoOverlap({
          state,
          doctorId: appt.doctor_id,
          startsAt,
          endsAt,
          excludeId: id,
        });
        appt.starts_at = new Date(startsAt).toISOString();
        appt.ends_at = new Date(endsAt).toISOString();
        return { rows: [] };
      },
    ],
    [
      (s) => s.includes("UPDATE appointments") && s.includes("status = $2"),
      (_s, [id, status]) => {
        const appt = state.appointments.find((a) => a.id === id);
        if (appt) appt.status = status;
        return { rows: [] };
      },
    ],
  ];
}

export function createSeededFakeDb() {
  const state = createFakeSeedState();
  const handlers = [
    ...buildRecordHandlers(state),
    ...buildNotificationLabStatHandlers(state),
    ...buildDirectoryHandlers(state),
    ...buildAppointmentHandlers(state),
    ...buildQueueHandlers(state),
    ...buildEmployeeHandlers(state),
  ];

  async function query(sql, params = []) {
    if (sql === "BEGIN" || sql === "COMMIT" || sql === "ROLLBACK") {
      return { rows: [] };
    }
    const match = handlers.find(([predicate]) => predicate(sql));
    if (!match) {
      throw new Error(`Unhandled SQL in fake_db: ${sql}`);
    }
    return match[1](sql, params);
  }

  return { state, query };
}
