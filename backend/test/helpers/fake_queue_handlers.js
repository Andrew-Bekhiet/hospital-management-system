import { filterQueueBySql, hydrateQueue } from "./fake_queries.js";

export function buildQueueHandlers(state) {
  return [
    [
      (s) =>
        s.includes("UPDATE queue_entries") &&
        s.includes("WHERE appointment_id = $1"),
      (_s, [appointmentId, queueStatus]) => {
        for (const q of state.queueEntries) {
          const active = ["waiting", "skipped", "called"].includes(q.status);
          if (q.appointment_id === appointmentId && active) {
            q.status = queueStatus;
            if (queueStatus === "called" && !q.called_at)
              q.called_at = new Date().toISOString();
            if (queueStatus === "completed" && !q.completed_at)
              q.completed_at = new Date().toISOString();
          }
        }
        return { rows: [] };
      },
    ],
    [
      (s) =>
        s.includes("FROM queue_entries q") && s.includes("WHERE q.id = $1"),
      (_s, [id]) => {
        const found = state.queueEntries.find((q) => q.id === id);
        return { rows: found ? [hydrateQueue(state, found)] : [] };
      },
    ],
    [
      (s) =>
        s.includes("FROM queue_entries q") &&
        s.includes("WHERE q.appointment_id = $1"),
      (_s, [appointmentId]) => {
        const found = state.queueEntries.find(
          (q) => q.appointment_id === appointmentId,
        );
        return { rows: found ? [hydrateQueue(state, found)] : [] };
      },
    ],
    [
      (s) =>
        s.includes("FROM queue_entries q") &&
        s.includes("q.status IN ('waiting', 'skipped', 'called')"),
      (_s, [patientId, queueDate]) => {
        const found = state.queueEntries
          .filter(
            (q) =>
              q.patient_id === patientId &&
              q.queue_date === queueDate &&
              ["waiting", "skipped", "called"].includes(q.status),
          )
          .sort(
            (a, b) => new Date(b.checked_in_at) - new Date(a.checked_in_at),
          )[0];
        return { rows: found ? [hydrateQueue(state, found)] : [] };
      },
    ],
    [
      (s) => s.includes("FROM queue_entries q"),
      (sql, params) => ({ rows: filterQueueBySql(state, sql, params) }),
    ],
    [
      (s) => s.includes("MAX(queue_number)"),
      (_s, [doctorId, queueDate]) => {
        const nums = state.queueEntries
          .filter((q) => q.doctor_id === doctorId && q.queue_date === queueDate)
          .map((q) => q.queue_number);
        return {
          rows: [{ next_number: nums.length ? Math.max(...nums) + 1 : 1 }],
        };
      },
    ],
    [
      (s) => s.includes("INSERT INTO queue_entries"),
      (_s, [appointmentId, patientId, doctorId, queueDate, queueNumber]) => {
        if (
          appointmentId !== null &&
          state.queueEntries.some((q) => q.appointment_id === appointmentId)
        ) {
          const err = new Error("duplicate appointment");
          err.code = "23505";
          err.constraint = "queue_entries_appointment_id_key";
          throw err;
        }
        if (
          state.queueEntries.some(
            (q) =>
              q.doctor_id === doctorId &&
              q.queue_date === queueDate &&
              q.queue_number === queueNumber,
          )
        ) {
          const err = new Error("duplicate queue number");
          err.code = "23505";
          err.constraint = "queue_entries_doctor_date_number_key";
          throw err;
        }
        const id = state.nextQueueId++;
        state.queueEntries.push({
          id,
          appointment_id: appointmentId,
          patient_id: patientId,
          doctor_id: doctorId,
          queue_date: queueDate,
          queue_number: queueNumber,
          status: "waiting",
          checked_in_at: new Date().toISOString(),
          called_at: null,
          completed_at: null,
        });
        return { rows: [{ id }] };
      },
    ],
    [
      (s) => s.includes("UPDATE queue_entries") && s.includes("WHERE id = $1"),
      (_s, [id, status]) => {
        const entry = state.queueEntries.find((q) => q.id === id);
        if (entry) {
          entry.status = status;
          if (status === "called" && !entry.called_at)
            entry.called_at = new Date().toISOString();
          if (status === "completed" && !entry.completed_at)
            entry.completed_at = new Date().toISOString();
        }
        return { rows: [] };
      },
    ],
  ];
}
