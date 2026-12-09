import { loadConfig } from "../config/env.js";
import { createPool, withTransaction } from "./pool.js";

const SAMPLE_DEPARTMENTS = [
  {
    code: "CARD",
    name: "Cardiology",
    description: "Heart and vascular care.",
    phone: "+20 2 0000 1001",
  },
  {
    code: "DERM",
    name: "Dermatology",
    description: "Skin, hair, and nail care.",
    phone: "+20 2 0000 1002",
  },
  {
    code: "PEDI",
    name: "Pediatrics",
    description: "Child and adolescent care.",
    phone: "+20 2 0000 1005",
  },
];

const SAMPLE_DOCTORS = [
  {
    firebaseUid: "demo-doctor-hana",
    email: "hana.mostafa@demo.hms",
    name: "Dr. Hana Mostafa",
    phone: "+20 100 000 0011",
    gender: "female",
    staffNumber: "D-1001",
    departmentCode: "CARD",
    specialty: "Cardiology",
    licenseNumber: "EG-MED-1001",
    schedules: [
      { dayOfWeek: 1, startTime: "09:00", endTime: "13:00", slotMinutes: 30 },
      { dayOfWeek: 3, startTime: "09:00", endTime: "13:00", slotMinutes: 30 },
    ],
  },
  {
    firebaseUid: "demo-doctor-omar",
    email: "omar.saleh@demo.hms",
    name: "Dr. Omar Saleh",
    phone: "+20 100 000 0012",
    gender: "male",
    staffNumber: "D-1002",
    departmentCode: "DERM",
    specialty: "Dermatology",
    licenseNumber: "EG-MED-1002",
    schedules: [
      { dayOfWeek: 2, startTime: "10:00", endTime: "14:00", slotMinutes: 20 },
      { dayOfWeek: 4, startTime: "10:00", endTime: "14:00", slotMinutes: 20 },
    ],
  },
];

const SAMPLE_PATIENTS = [
  {
    firebaseUid: "demo-patient-mariam",
    email: "mariam@example.com",
    name: "Mariam Adel",
    phone: "+20 100 000 0001",
    gender: "female",
    patientNumber: "P-1001",
    address: "12 Nile Street, Cairo",
  },
  {
    firebaseUid: "demo-patient-salma",
    email: "salma.fathy@demo.hms",
    name: "Salma Fathy",
    phone: "+20 100 000 0002",
    gender: "female",
    patientNumber: "P-1002",
    address: "8 Zamalek, Cairo",
  },
];

async function upsertDepartment(client, dept) {
  const res = await client.query(
    `INSERT INTO departments (code, name, description, phone)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description
     RETURNING id`,
    [dept.code, dept.name, dept.description, dept.phone],
  );
  return Number(res.rows[0].id);
}

async function seedDoctor(client, doctor, departmentId) {
  const userRes = await client.query(
    `INSERT INTO users (firebase_uid, email, full_name, phone, gender, role_id)
     SELECT $1, lower($2), $3, $4, $5, r.id FROM roles r WHERE r.code = 'doctor'
     ON CONFLICT (firebase_uid) DO UPDATE SET full_name = EXCLUDED.full_name
     RETURNING id`,
    [
      doctor.firebaseUid,
      doctor.email,
      doctor.name,
      doctor.phone,
      doctor.gender,
    ],
  );
  const userId = Number(userRes.rows[0].id);

  const staffRes = await client.query(
    `INSERT INTO staff (user_id, staff_number, department_id, job_title)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (user_id) DO UPDATE SET department_id = EXCLUDED.department_id
     RETURNING id`,
    [userId, doctor.staffNumber, departmentId, doctor.specialty],
  );
  const staffId = Number(staffRes.rows[0].id);

  const docRes = await client.query(
    `INSERT INTO doctors (staff_id, specialty, license_number)
     VALUES ($1, $2, $3)
     ON CONFLICT (staff_id) DO UPDATE SET specialty = EXCLUDED.specialty
     RETURNING id`,
    [staffId, doctor.specialty, doctor.licenseNumber],
  );
  const doctorId = Number(docRes.rows[0].id);

  for (const sched of doctor.schedules) {
    await client.query(
      `INSERT INTO schedules (doctor_id, day_of_week, start_time, end_time, slot_minutes, valid_from)
       VALUES ($1, $2, $3::time, $4::time, $5, CURRENT_DATE)
       ON CONFLICT DO NOTHING`,
      [
        doctorId,
        sched.dayOfWeek,
        sched.startTime,
        sched.endTime,
        sched.slotMinutes,
      ],
    );
  }
}

async function seedPatient(client, patient) {
  const userRes = await client.query(
    `INSERT INTO users (firebase_uid, email, full_name, phone, gender, role_id)
     SELECT $1, lower($2), $3, $4, $5, r.id FROM roles r WHERE r.code = 'patient'
     ON CONFLICT (firebase_uid) DO UPDATE SET full_name = EXCLUDED.full_name
     RETURNING id`,
    [
      patient.firebaseUid,
      patient.email,
      patient.name,
      patient.phone,
      patient.gender,
    ],
  );
  const userId = Number(userRes.rows[0].id);

  await client.query(
    `INSERT INTO patients (user_id, patient_number, address)
     VALUES ($1, $2, $3)
     ON CONFLICT (user_id) DO NOTHING`,
    [userId, patient.patientNumber, patient.address],
  );
}

export async function seedSampleDirectory(db) {
  await withTransaction(db, async (client) => {
    const deptIds = {};
    for (const dept of SAMPLE_DEPARTMENTS) {
      deptIds[dept.code] = await upsertDepartment(client, dept);
    }
    for (const doctor of SAMPLE_DOCTORS) {
      await seedDoctor(client, doctor, deptIds[doctor.departmentCode]);
    }
    for (const patient of SAMPLE_PATIENTS) {
      await seedPatient(client, patient);
    }
  });
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const config = loadConfig();
  const pool = createPool(config.databaseUrl);
  try {
    await seedSampleDirectory(pool);
    console.log(
      "Sample departments, doctors, schedules, and fictional patients seeded.",
    );
  } finally {
    await pool.end();
  }
}
