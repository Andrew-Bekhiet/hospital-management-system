import { uniqueConflict } from "./fake_records.js";

function findRelations(state, user) {
  const staff = state.staff.find((item) => item.user_id === user.id) ?? null;
  const department =
    state.departments.find((item) => item.id === staff?.department_id) ?? null;
  const doctor =
    state.doctors.find((item) => item.staff_id === staff?.id) ?? null;
  return { staff, department, doctor };
}

function pick(record, key) {
  return record ? record[key] : null;
}

function hydrateEmployee(state, user) {
  const role = state.roles.find((item) => item.id === user.role_id);
  const { staff, department, doctor } = findRelations(state, user);

  return {
    id: user.id,
    firebase_uid: user.firebase_uid,
    email: user.email,
    full_name: user.full_name,
    phone: user.phone,
    gender: user.gender ?? null,
    is_active: user.is_active,
    role: role.code,
    staff_id: pick(staff, "id"),
    staff_number: pick(staff, "staff_number"),
    job_title: pick(staff, "job_title"),
    hired_on: pick(staff, "hired_on"),
    department_id: pick(department, "id"),
    department_code: pick(department, "code"),
    department_name: pick(department, "name"),
    doctor_id: pick(doctor, "id"),
    specialty: pick(doctor, "specialty"),
    license_number: pick(doctor, "license_number"),
  };
}

function filterEmployees(state, sql, params) {
  let rows = state.users
    .filter((user) => state.staff.some((s) => s.user_id === user.id))
    .map((user) => hydrateEmployee(state, user));

  if (sql.includes("r.code = $")) {
    const role = params.find((value) =>
      state.roles.some((r) => r.code === value),
    );
    if (role) rows = rows.filter((row) => row.role === role);
  }
  if (sql.includes("u.is_active = $")) {
    const active = params.find((value) => typeof value === "boolean");
    if (typeof active === "boolean") {
      rows = rows.filter((row) => row.is_active === active);
    }
  }
  if (sql.includes("ILIKE $")) {
    const term = params
      .filter((value) => typeof value === "string" && value.startsWith("%"))
      .map((value) => value.slice(1, -1).toLowerCase())[0];
    if (term) {
      rows = rows.filter((row) =>
        [row.full_name, row.email, row.phone, row.staff_number]
          .filter(Boolean)
          .some((value) => value.toLowerCase().includes(term)),
      );
    }
  }

  return rows.sort((a, b) => a.full_name.localeCompare(b.full_name));
}

export function buildEmployeeHandlers(state) {
  return [
    [
      (s) =>
        s.includes("SELECT id, firebase_uid, email, full_name, is_active") &&
        s.includes("FROM users") &&
        s.includes("WHERE email = $1"),
      (_s, [email]) => {
        const user = state.users.find((item) => item.email === email);
        return { rows: user ? [user] : [] };
      },
    ],
    [
      (s) =>
        s.includes("FROM users u") &&
        s.includes("JOIN staff s ON s.user_id = u.id") &&
        s.includes("WHERE u.id = $1"),
      (_s, [id]) => {
        const user = state.users.find((item) => item.id === id);
        return { rows: user ? [hydrateEmployee(state, user)] : [] };
      },
    ],
    [
      (s) =>
        s.includes("FROM users u") &&
        s.includes("JOIN staff s ON s.user_id = u.id"),
      (sql, params) => ({ rows: filterEmployees(state, sql, params) }),
    ],
    [
      (s) => s.includes("SELECT id, email FROM users WHERE email = $1"),
      (_s, [email]) => {
        const user = state.users.find((item) => item.email === email);
        return { rows: user ? [{ id: user.id, email: user.email }] : [] };
      },
    ],
    [
      (s) => s.includes("SELECT id, code FROM roles WHERE code = $1"),
      (_s, [code]) => {
        const role = state.roles.find((item) => item.code === code);
        return { rows: role ? [{ id: role.id, code: role.code }] : [] };
      },
    ],
    [
      (s) =>
        s.includes("SELECT id, code, name, is_active FROM departments") &&
        s.includes("WHERE id = $1"),
      (_s, [id]) => {
        const department = state.departments.find((item) => item.id === id);
        return { rows: department ? [department] : [] };
      },
    ],
    [
      (s) =>
        s.includes("COALESCE(MAX(id), 0)::int + 1001") &&
        s.includes("FROM staff"),
      () => ({
        rows: [
          {
            next_seq:
              state.staff.reduce((max, item) => Math.max(max, item.id), 0) +
              1001,
          },
        ],
      }),
    ],
    [
      (s) => s.includes("INSERT INTO staff"),
      (_s, [userId, staffNumber, departmentId, jobTitle, hiredOn]) => {
        if (state.staff.some((item) => item.staff_number === staffNumber)) {
          return { rows: [] };
        }
        const id = state.nextStaffId++;
        state.staff.push({
          id,
          user_id: userId,
          staff_number: staffNumber,
          department_id: departmentId,
          job_title: jobTitle,
          hired_on: hiredOn,
        });
        return { rows: [{ id }] };
      },
    ],
    [
      (s) => s.includes("INSERT INTO doctors"),
      (_s, [staffId, specialty, licenseNumber]) => {
        if (
          licenseNumber &&
          state.doctors.some((item) => item.license_number === licenseNumber)
        ) {
          throw uniqueConflict("doctors_license_number_key");
        }
        const id = state.nextDoctorId++;
        state.doctors.push({
          id,
          staff_id: staffId,
          specialty,
          license_number: licenseNumber,
        });
        return { rows: [{ id }] };
      },
    ],
    [
      (s) => s.includes("SELECT id FROM doctors WHERE staff_id = $1"),
      (_s, [staffId]) => {
        const doctor = state.doctors.find((item) => item.staff_id === staffId);
        return { rows: doctor ? [{ id: doctor.id }] : [] };
      },
    ],
    [
      (s) => s.includes("UPDATE users SET is_active = $2"),
      (_s, [id, isActive]) => {
        const user = state.users.find((item) => item.id === id);
        if (user) user.is_active = isActive;
        return { rows: [] };
      },
    ],
    [
      (s) => s.includes("UPDATE users SET role_id = $2"),
      (_s, [id, roleId]) => {
        const user = state.users.find((item) => item.id === id);
        if (user) user.role_id = roleId;
        return { rows: [] };
      },
    ],
  ];
}
