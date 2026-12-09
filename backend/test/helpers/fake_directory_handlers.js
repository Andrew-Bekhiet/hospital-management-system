import { buildPatientHandlers } from "./fake_patient_handlers.js";
import { hydrateDoctor, uniqueConflict } from "./fake_records.js";

function buildDeptAndDoctorHandlers(state) {
  return [
    [
      (s) => s.includes("FROM departments") && s.includes("WHERE id = $1"),
      (_s, [id]) => ({ rows: state.departments.filter((d) => d.id === id) }),
    ],
    [
      (s) => s.includes("FROM departments") && s.includes("ORDER BY name ASC"),
      (sql) => ({
        rows: state.departments
          .filter((d) => !sql.includes("is_active = true") || d.is_active)
          .sort((a, b) => a.name.localeCompare(b.name)),
      }),
    ],
    [
      (s) => s.includes("INSERT INTO departments"),
      (_s, [code, name, description, phone]) => {
        if (state.departments.some((d) => d.code === code || d.name === name))
          throw uniqueConflict("departments_code_key");
        const created = {
          id: state.nextDepartmentId++,
          code,
          name,
          description,
          phone,
          is_active: true,
        };
        state.departments.push(created);
        return { rows: [created] };
      },
    ],
    [
      (s) => s.includes("UPDATE departments"),
      (_s, [id, name, description, phone, isActive]) => {
        const d = state.departments.find((item) => item.id === id);
        if (!d) return { rows: [] };
        if (name) d.name = name;
        if (description !== null) d.description = description;
        if (phone !== null) d.phone = phone;
        if (isActive !== null) d.is_active = isActive;
        return { rows: [d] };
      },
    ],
    [
      (s) =>
        s.includes("FROM doctors d") &&
        s.includes("WHERE d.id = $1") &&
        s.includes("d.license_number"),
      (_s, [id]) => {
        const doc = state.doctors.find((d) => d.id === id);
        return { rows: doc ? [hydrateDoctor(state, doc)] : [] };
      },
    ],
    [
      (s) =>
        s.includes("FROM doctors d") && s.includes("ORDER BY u.full_name ASC"),
      (sql, params) => {
        let rows = state.doctors
          .map((d) => hydrateDoctor(state, d))
          .filter((r) => r.is_active);
        for (const m of sql.matchAll(/(\w+\.\w+)\s+(?:=|ILIKE)\s+\$(\d+)/g)) {
          const val = params[Number(m[2]) - 1];
          if (m[1] === "s.department_id")
            rows = rows.filter((r) => r.department_id === val);
          if (m[1] === "u.gender") rows = rows.filter((r) => r.gender === val);
        }
        return { rows: rows.sort((a, b) => a.name.localeCompare(b.name)) };
      },
    ],
    [
      (s) => s.includes("FROM schedules") && s.includes("ANY($1"),
      (_s, [doctorIds]) => ({
        rows: state.schedules.filter(
          (sc) => doctorIds.includes(sc.doctor_id) && sc.is_active,
        ),
      }),
    ],
    [
      (s) =>
        s.includes("FROM schedules") &&
        s.includes("WHERE doctor_id = $1 AND is_active = true"),
      (_s, [doctorId]) => ({
        rows: state.schedules
          .filter((sc) => sc.doctor_id === doctorId && sc.is_active)
          .sort(
            (a, b) =>
              a.day_of_week - b.day_of_week ||
              a.start_time.localeCompare(b.start_time),
          ),
      }),
    ],
    [
      (s) => s.includes("INSERT INTO schedules"),
      (
        _s,
        [
          doctorId,
          dayOfWeek,
          startTime,
          endTime,
          slotMinutes,
          validFrom,
          validTo,
        ],
      ) => {
        const created = {
          id: state.nextScheduleId++,
          doctor_id: doctorId,
          day_of_week: dayOfWeek,
          start_time: startTime.length === 5 ? `${startTime}:00` : startTime,
          end_time: endTime.length === 5 ? `${endTime}:00` : endTime,
          slot_minutes: slotMinutes,
          valid_from: validFrom,
          valid_to: validTo,
          is_active: true,
        };
        state.schedules.push(created);
        return { rows: [created] };
      },
    ],
    [
      (s) => s.includes("UPDATE schedules") && s.includes("is_active = false"),
      (_s, [scheduleId, doctorId]) => {
        const sc = state.schedules.find(
          (item) =>
            item.id === scheduleId &&
            item.doctor_id === doctorId &&
            item.is_active,
        );
        if (!sc) return { rows: [] };
        sc.is_active = false;
        return { rows: [{ id: sc.id }] };
      },
    ],
  ];
}

export function buildDirectoryHandlers(state) {
  return [...buildPatientHandlers(state), ...buildDeptAndDoctorHandlers(state)];
}
