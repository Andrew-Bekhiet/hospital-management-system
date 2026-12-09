export function hydrateAppointment(state, a) {
  const doc = state.doctors.find((d) => d.id === a.doctor_id);
  const st = state.staff.find((s) => s.id === doc.staff_id);
  const du = state.users.find((u) => u.id === st.user_id);
  const dept = state.departments.find((dp) => dp.id === st.department_id);
  const pat = state.patients.find((p) => p.id === a.patient_id);
  const pu = state.users.find((u) => u.id === pat.user_id);
  const q = state.queueEntries.find((qe) => qe.appointment_id === a.id);
  return {
    ...a,
    db_status: a.status,
    doctor_name: du.full_name,
    doctor_specialty: doc.specialty,
    department_name: dept ? dept.name : null,
    patient_name: pu.full_name,
    patient_number: pat.patient_number,
    patient_user_id: pu.id,
    queue_entry_id: q ? q.id : null,
    queue_number: q ? q.queue_number : null,
    queue_date: q ? q.queue_date : null,
    queue_status: q ? q.status : null,
  };
}

export function hydrateQueue(state, q) {
  const doc = state.doctors.find((d) => d.id === q.doctor_id);
  const st = state.staff.find((s) => s.id === doc.staff_id);
  const du = state.users.find((u) => u.id === st.user_id);
  const pat = state.patients.find((p) => p.id === q.patient_id);
  const pu = state.users.find((u) => u.id === pat.user_id);
  const scheds = state.schedules.filter(
    (s) => s.doctor_id === q.doctor_id && s.is_active,
  );
  const slotMinutes = scheds.length
    ? Math.min(...scheds.map((s) => s.slot_minutes))
    : 15;
  const aheadCount = state.queueEntries.filter(
    (other) =>
      other.doctor_id === q.doctor_id &&
      other.queue_date === q.queue_date &&
      other.status === "waiting" &&
      other.queue_number < q.queue_number,
  ).length;
  return {
    ...q,
    patient_name: pu.full_name,
    patient_number: pat.patient_number,
    doctor_name: du.full_name,
    doctor_specialty: doc.specialty,
    slot_minutes: slotMinutes,
    ahead_count: aheadCount,
  };
}

export function assertNoOverlap({
  state,
  doctorId,
  startsAt,
  endsAt,
  excludeId,
}) {
  const startMs = new Date(startsAt).getTime();
  const endMs = new Date(endsAt).getTime();
  const conflict = state.appointments.some(
    (a) =>
      a.id !== excludeId &&
      a.doctor_id === doctorId &&
      a.status === "scheduled" &&
      new Date(a.starts_at).getTime() < endMs &&
      new Date(a.ends_at).getTime() > startMs,
  );
  if (conflict) {
    const err = new Error("exclusion_violation");
    err.code = "23P01";
    throw err;
  }
}

export function filterAppointmentsBySql(state, sql, params) {
  let rows = state.appointments.slice();
  for (const m of sql.matchAll(/(a\.\w+\s*[><=]+\s*\$(\d+))/g)) {
    const val = params[Number(m[2]) - 1];
    if (m[1].startsWith("a.ends_at >")) {
      rows = rows.filter((a) => new Date(a.ends_at) > new Date(val));
    } else if (m[1].startsWith("a.starts_at <")) {
      rows = rows.filter((a) => new Date(a.starts_at) < new Date(val));
    } else if (m[1].startsWith("a.doctor_id =")) {
      rows = rows.filter((a) => a.doctor_id === val);
    } else if (m[1].startsWith("a.patient_id =")) {
      rows = rows.filter((a) => a.patient_id === val);
    }
  }
  return rows
    .sort((a, b) => new Date(a.starts_at) - new Date(b.starts_at))
    .map((a) => hydrateAppointment(state, a));
}

export function filterQueueBySql(state, sql, params) {
  let rows = state.queueEntries.filter((q) => q.queue_date === params[0]);
  for (const m of sql.matchAll(/(q\.\w+\s*=\s*\$(\d+))/g)) {
    const val = params[Number(m[2]) - 1];
    if (m[1].startsWith("q.doctor_id"))
      rows = rows.filter((q) => q.doctor_id === val);
    if (m[1].startsWith("q.patient_id"))
      rows = rows.filter((q) => q.patient_id === val);
    if (m[1].startsWith("q.status"))
      rows = rows.filter((q) => q.status === val);
  }
  return rows
    .sort(
      (a, b) => a.doctor_id - b.doctor_id || a.queue_number - b.queue_number,
    )
    .map((q) => hydrateQueue(state, q));
}
