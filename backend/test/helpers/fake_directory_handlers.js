import { buildDeptAndDoctorHandlers } from "./fake_department_doctor_handlers.js";
import { hydrateDoctor, uniqueConflict } from "./fake_directory_helpers.js";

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
      (s) =>
        s.includes("FROM encounters e") &&
        s.includes("WHERE e.patient_id = $1"),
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
      (s) =>
        s.includes("FROM prescriptions pr") &&
        s.includes("WHERE e.patient_id = $1"),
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
      (s) =>
        s.includes("FROM lab_orders lo") &&
        s.includes("WHERE e.patient_id = $1"),
      (_s, [patientId]) => ({
        rows: state.labOrders
          .filter((lo) =>
            state.encounters.some(
              (e) => e.id === lo.encounter_id && e.patient_id === patientId,
            ),
          )
          .map((lo) => {
            const enc = state.encounters.find((e) => e.id === lo.encounter_id);
            const result = state.labResults.find(
              (item) => item.lab_order_id === lo.id,
            );
            return {
              ...lo,
              doctor_id: enc.doctor_id,
              doctor_name: hydrateDoctor(
                state,
                state.doctors.find((d) => d.id === enc.doctor_id),
              ).name,
              released_at: result?.released_at ?? null,
              released_on: result?.released_at
                ? result.released_at.slice(0, 10)
                : null,
              result_file_name: result?.result_file_name ?? null,
            };
          }),
      }),
    ],
  ];
}

export function buildDirectoryHandlers(state) {
  return [...buildPatientHandlers(state), ...buildDeptAndDoctorHandlers(state)];
}
