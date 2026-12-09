function hydratePatient(state, p) {
  const u = state.users.find((item) => item.id === p.user_id);
  return {
    ...p,
    name: u.full_name,
    email: u.email,
    phone: u.phone,
    gender: u.gender,
    is_active: u.is_active,
  };
}

function hydrateDoctor(state, d) {
  const st = state.staff.find((s) => s.id === d.staff_id);
  const u = state.users.find((item) => item.id === st.user_id);
  const dept = state.departments.find((dp) => dp.id === st.department_id);
  return {
    id: d.id,
    specialty: d.specialty,
    license_number: d.license_number,
    name: u.full_name,
    email: u.email,
    phone: u.phone,
    gender: u.gender,
    is_active: u.is_active,
    department_id: dept ? dept.id : null,
    department_code: dept ? dept.code : null,
    department_name: dept ? dept.name : null,
  };
}

function uniqueConflict(constraint) {
  const err = new Error(`unique_violation: ${constraint}`);
  err.code = "23505";
  err.constraint = constraint;
  return err;
}

function buildPatientHandlers(state) {
  return [
    [
      (s) =>
        s.includes("FROM patients p") &&
        s.includes("JOIN users u") &&
        s.includes("WHERE p.id = $1"),
      (_s, [id]) => {
        const p = state.patients.find((item) => item.id === id);
        return { rows: p ? [hydratePatient(state, p)] : [] };
      },
    ],
    [
      (s) => s.includes("SELECT id, email FROM users WHERE firebase_uid = $1"),
      (_s, [uid]) => {
        const u = state.users.find((item) => item.firebase_uid === uid);
        return { rows: u ? [{ id: u.id, email: u.email }] : [] };
      },
    ],
    [
      (s) => s.includes("SELECT id FROM roles WHERE code = $1"),
      (_s, [code]) => {
        const r = state.roles.find((item) => item.code === code);
        return { rows: r ? [{ id: r.id }] : [] };
      },
    ],
    [
      (s) => s.includes("INSERT INTO users"),
      (_s, [firebaseUid, email, fullName, phone, gender, roleId]) => {
        const low = email.toLowerCase();
        if (state.users.some((u) => u.firebase_uid === firebaseUid))
          throw uniqueConflict("users_firebase_uid_key");
        if (state.users.some((u) => u.email === low))
          throw uniqueConflict("users_email_key");
        const id = state.nextUserId++;
        state.users.push({
          id,
          firebase_uid: firebaseUid,
          email: low,
          full_name: fullName,
          phone,
          gender,
          role_id: roleId,
          is_active: true,
        });
        return { rows: [{ id }] };
      },
    ],
    [
      (s) => s.includes("FROM patients") && s.includes("next_seq"),
      () => ({ rows: [{ next_seq: state.patients.length + 1001 }] }),
    ],
    [
      (s) => s.includes("INSERT INTO patients"),
      (_s, [userId, patientNumber, dob, address, ecName, ecRel, ecPhone]) => {
        if (state.patients.some((p) => p.patient_number === patientNumber))
          throw uniqueConflict("patients_patient_number_key");
        const id = state.nextPatientId++;
        state.patients.push({
          id,
          user_id: userId,
          patient_number: patientNumber,
          date_of_birth: dob,
          address,
          emergency_contact_name: ecName,
          emergency_contact_relationship: ecRel,
          emergency_contact_phone: ecPhone,
        });
        return { rows: [{ id }] };
      },
    ],
    [
      (s) => s.includes("FROM patients p") && s.includes("JOIN users u"),
      (sql, params) => {
        let rows = state.patients
          .map((p) => hydratePatient(state, p))
          .filter((r) => r.is_active);
        if (sql.includes("ILIKE $1")) {
          const term = params[1].toLowerCase();
          rows = rows.filter(
            (r) =>
              r.patient_number.toLowerCase().includes(term) ||
              r.name.toLowerCase().includes(term) ||
              r.phone.toLowerCase().includes(term) ||
              String(r.id) === params[1],
          );
        }
        if (sql.includes("u.gender =")) {
          const g = params[params.length - 1];
          rows = rows.filter((r) => r.gender === g);
        }
        return { rows };
      },
    ],
    [
      (s) => s.includes("UPDATE users") && s.includes("full_name = $2"),
      (_s, [userId, name, phone, gender]) => {
        const u = state.users.find((item) => item.id === userId);
        if (u) {
          u.full_name = name;
          u.phone = phone;
          if (gender) u.gender = gender;
        }
        return { rows: [] };
      },
    ],
    [
      (s) => s.includes("UPDATE patients"),
      (_s, [id, dob, address, ecName, ecRel, ecPhone]) => {
        const p = state.patients.find((item) => item.id === id);
        if (p) {
          if (dob) p.date_of_birth = dob;
          p.address = address;
          p.emergency_contact_name = ecName;
          p.emergency_contact_relationship = ecRel;
          p.emergency_contact_phone = ecPhone;
        }
        return { rows: [] };
      },
    ],
    [
      (s) => s.includes("FROM encounters e"),
      (_s, [patientId]) => ({
        rows: state.encounters
          .filter((e) => e.patient_id === patientId)
          .map((e) => ({
            ...e,
            doctor_name: hydrateDoctor(
              state,
              state.doctors.find((d) => d.id === e.doctor_id),
            ).name,
          })),
      }),
    ],
    [
      (s) => s.includes("FROM prescriptions pr"),
      (_s, [patientId]) => ({
        rows: state.prescriptions
          .filter((pr) =>
            state.encounters.some(
              (e) => e.id === pr.encounter_id && e.patient_id === patientId,
            ),
          )
          .map((pr) => {
            const enc = state.encounters.find((e) => e.id === pr.encounter_id);
            return {
              ...pr,
              doctor_id: enc.doctor_id,
              doctor_name: hydrateDoctor(
                state,
                state.doctors.find((d) => d.id === enc.doctor_id),
              ).name,
            };
          }),
      }),
    ],
    [
      (s) => s.includes("FROM lab_orders lo"),
      (_s, [patientId]) => ({
        rows: state.labOrders
          .filter((lo) =>
            state.encounters.some(
              (e) => e.id === lo.encounter_id && e.patient_id === patientId,
            ),
          )
          .map((lo) => {
            const enc = state.encounters.find((e) => e.id === lo.encounter_id);
            return {
              ...lo,
              doctor_id: enc.doctor_id,
              doctor_name: hydrateDoctor(
                state,
                state.doctors.find((d) => d.id === enc.doctor_id),
              ).name,
            };
          }),
      }),
    ],
  ];
}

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
