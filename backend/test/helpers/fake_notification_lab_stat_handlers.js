function hydrateLabOrder(state, order) {
  const encounter = state.encounters.find(
    (item) => item.id === order.encounter_id,
  );
  const patient = state.patients.find(
    (item) => item.id === encounter.patient_id,
  );
  const user = state.users.find((item) => item.id === patient.user_id);
  return {
    id: order.id,
    encounter_id: order.encounter_id,
    ordered_at: order.ordered_at ?? `${order.ordered_on}T09:00:00Z`,
    status: order.status,
    lab_test_code: order.lab_test_code,
    lab_test_name: order.lab_test_name,
    patient_id: patient.id,
    doctor_id: encounter.doctor_id,
    patient_user_id: user.id,
    patient_name: user.full_name,
    result_id: order.result_id,
    uploaded_at: order.uploaded_at ?? null,
    released_at: order.released_at ?? null,
  };
}

function localDate(value) {
  return new Date(value).toISOString().slice(0, 10);
}

function appointmentsInRange(state, from, to) {
  return state.appointments.filter((appointment) => {
    const date = localDate(appointment.starts_at);
    return date >= from && date <= to;
  });
}

function daysBetween(from, to) {
  const days = [];
  const cursor = new Date(`${from}T00:00:00Z`);
  const end = new Date(`${to}T00:00:00Z`);
  while (cursor <= end) {
    days.push(cursor.toISOString().slice(0, 10));
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return days;
}

function perDayRows(state, from, to) {
  const appointments = appointmentsInRange(state, from, to);
  return daysBetween(from, to).map((date) => ({
    date,
    count: appointments.filter((a) => localDate(a.starts_at) === date).length,
  }));
}

function perDepartmentRows(state, from, to) {
  const appointments = appointmentsInRange(state, from, to);
  return state.departments
    .filter((department) => department.is_active)
    .map((department) => {
      const doctorIds = state.doctors
        .filter((doctor) => {
          const staff = state.staff.find((item) => item.id === doctor.staff_id);
          return staff.department_id === department.id;
        })
        .map((doctor) => doctor.id);
      return {
        department_id: department.id,
        department_code: department.code,
        department_name: department.name,
        count: appointments.filter((a) => doctorIds.includes(a.doctor_id))
          .length,
      };
    })
    .sort((a, b) => a.department_name.localeCompare(b.department_name));
}

export function buildNotificationLabStatHandlers(state) {
  return [
    [
      (s) => s.includes("FROM lab_orders lo") && s.includes("WHERE lo.id = $1"),
      (_s, [id]) => {
        const order = state.labOrders.find((item) => item.id === id);
        return { rows: order ? [hydrateLabOrder(state, order)] : [] };
      },
    ],
    [
      (s) => s.includes("UPDATE lab_results") && s.includes("released_at = $3"),
      (_s, [labOrderId, doctorId, releasedAt]) => {
        const order = state.labOrders.find((item) => item.id === labOrderId);
        if (!order || !order.result_id || order.released_at) {
          return { rows: [] };
        }
        order.released_at = new Date(releasedAt).toISOString();
        order.released_by_doctor_id = doctorId;
        return { rows: [{ id: order.result_id }] };
      },
    ],
    [
      (s) =>
        s.includes("UPDATE lab_orders") && s.includes("status = 'released'"),
      (_s, [labOrderId]) => {
        const order = state.labOrders.find((item) => item.id === labOrderId);
        if (order) order.status = "released";
        return { rows: [] };
      },
    ],
    [
      (s) => s.includes("generate_series"),
      (_s, [from, to]) => ({ rows: perDayRows(state, from, to) }),
    ],
    [
      (s) =>
        s.includes("dep.code AS department_code") && s.includes("count(a.id)"),
      (_s, [from, to]) => ({ rows: perDepartmentRows(state, from, to) }),
    ],
    [
      (s) => s.includes("a.status = 'no_show'"),
      (_s, [from, to]) => ({
        rows: [
          {
            count: appointmentsInRange(state, from, to).filter(
              (a) => a.status === "no_show",
            ).length,
          },
        ],
      }),
    ],
    [
      (s) =>
        s.includes("count(*)::int AS count") && s.includes("FROM patients"),
      () => ({ rows: [{ count: state.patients.length }] }),
    ],
    [
      (s) => s.includes("INSERT INTO notifications"),
      (_s, [userId, type, title, body]) => {
        const id = state.nextNotificationId++;
        state.notifications.push({
          id,
          user_id: userId,
          type,
          title,
          body,
          read_at: null,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        });
        return { rows: [{ id }] };
      },
    ],
    [
      (s) =>
        s.includes("FROM notifications") && s.includes("WHERE user_id = $1"),
      (_s, [userId]) => ({
        rows: state.notifications
          .filter((item) => item.user_id === userId)
          .sort(
            (a, b) =>
              new Date(b.created_at) - new Date(a.created_at) || b.id - a.id,
          ),
      }),
    ],
    [
      (s) => s.includes("UPDATE notifications") && s.includes("read_at"),
      (_s, [notificationId, userId]) => {
        const notification = state.notifications.find(
          (item) => item.id === notificationId && item.user_id === userId,
        );
        if (!notification) return { rows: [] };
        notification.read_at = notification.read_at ?? new Date().toISOString();
        return { rows: [notification] };
      },
    ],
  ];
}
