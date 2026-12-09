import { hydrateDoctor, uniqueConflict } from "./fake_directory_helpers.js";

export function buildDeptAndDoctorHandlers(state) {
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
        const department = state.departments.find((item) => item.id === id);
        if (!department) return { rows: [] };
        if (name) department.name = name;
        if (description !== null) department.description = description;
        if (phone !== null) department.phone = phone;
        if (isActive !== null) department.is_active = isActive;
        return { rows: [department] };
      },
    ],
    [
      (s) =>
        s.includes("FROM doctors d") &&
        s.includes("WHERE d.id = $1") &&
        s.includes("d.license_number"),
      (_s, [id]) => {
        const doctor = state.doctors.find((item) => item.id === id);
        return { rows: doctor ? [hydrateDoctor(state, doctor)] : [] };
      },
    ],
    [
      (s) =>
        s.includes("FROM doctors d") && s.includes("ORDER BY u.full_name ASC"),
      (sql, params) => {
        let rows = state.doctors
          .map((doctor) => hydrateDoctor(state, doctor))
          .filter((row) => row.is_active);
        for (const match of sql.matchAll(
          /(\w+\.\w+)\s+(?:=|ILIKE)\s+\$(\d+)/g,
        )) {
          const value = params[Number(match[2]) - 1];
          if (match[1] === "s.department_id")
            rows = rows.filter((row) => row.department_id === value);
          if (match[1] === "u.gender")
            rows = rows.filter((row) => row.gender === value);
        }
        return { rows: rows.sort((a, b) => a.name.localeCompare(b.name)) };
      },
    ],
    [
      (s) => s.includes("FROM schedules") && s.includes("ANY($1"),
      (_s, [doctorIds]) => ({
        rows: state.schedules.filter(
          (schedule) =>
            doctorIds.includes(schedule.doctor_id) && schedule.is_active,
        ),
      }),
    ],
    [
      (s) =>
        s.includes("FROM schedules") &&
        s.includes("WHERE doctor_id = $1 AND is_active = true"),
      (_s, [doctorId]) => ({
        rows: state.schedules
          .filter(
            (schedule) => schedule.doctor_id === doctorId && schedule.is_active,
          )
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
        const schedule = state.schedules.find(
          (item) =>
            item.id === scheduleId &&
            item.doctor_id === doctorId &&
            item.is_active,
        );
        if (!schedule) return { rows: [] };
        schedule.is_active = false;
        return { rows: [{ id: schedule.id }] };
      },
    ],
  ];
}
