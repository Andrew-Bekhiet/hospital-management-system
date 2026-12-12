-- Hospital Management System — HOS-11 fictional demo data
--
-- Every name, phone number, identifier, and record here is fictional. No real
-- patient data is used, in line with Egypt's Law 151/2020. The dataset is
-- idempotent: re-running it updates the same rows and never duplicates them.
--
-- Run after database/schema.sql:
--   psql -v ON_ERROR_STOP=1 -d hms -f database/seed/demo_data.sql
--
-- Or use database/seed/load_demo.sh, which also creates the schema when needed.
--
-- Login accounts (Firebase owns the passwords; this seed creates the matching
-- PostgreSQL profiles only):
--
--   patient         mariam@example.com       demo-patient-mariam
--   doctor          hana.mostafa@demo.hms    demo-doctor-hana
--   receptionist    nour.hassan@demo.hms     demo-reception-nour
--   administrator   dina.kamal@demo.hms      demo-admin-dina
--   lab_technician  tarek.samir@demo.hms     demo-lab-tarek
--
-- The loader cannot create Firebase users without a service account: create
-- these users in Firebase Auth with the same UIDs and a shared demo password
-- before signing in. The database profiles below are already seeded.
-- No password, reset token, or session is stored in PostgreSQL, by design.
--
-- Dates are anchored to the demo week of 14 December 2026 (Africa/Cairo).

\set ON_ERROR_STOP on

-- Reference roles and permissions are a prerequisite. That script manages its
-- own transaction, so it runs before the demo transaction opens.
\ir roles_and_permissions.sql

BEGIN;

-- ---------------------------------------------------------------------------
-- Demo people
-- ---------------------------------------------------------------------------

CREATE TEMP TABLE demo_users (
    firebase_uid text PRIMARY KEY,
    email        text NOT NULL,
    full_name    text NOT NULL,
    phone        text NOT NULL,
    gender       text,
    role_code    text NOT NULL
) ON COMMIT DROP;

INSERT INTO demo_users (firebase_uid, email, full_name, phone, gender, role_code) VALUES
    ('demo-patient-mariam', 'mariam@example.com',       'Mariam Adel',        '+20 100 000 0001', 'female', 'patient'),
    ('demo-patient-salma',  'salma.fathy@demo.hms',     'Salma Fathy',        '+20 100 000 0002', 'female', 'patient'),
    ('demo-patient-youssef', 'youssef.ibrahim@demo.hms', 'Youssef Ibrahim',   '+20 100 000 0003', 'male',   'patient'),
    ('demo-patient-layla',  'layla.mansour@demo.hms',   'Layla Mansour',      '+20 100 000 0004', 'female', 'patient'),
    ('demo-patient-khaled', 'khaled.nabil@demo.hms',    'Khaled Nabil',       '+20 100 000 0005', 'male',   'patient'),
    ('demo-doctor-hana',    'hana.mostafa@demo.hms',    'Dr. Hana Mostafa',   '+20 100 000 0011', 'female', 'doctor'),
    ('demo-doctor-omar',    'omar.saleh@demo.hms',      'Dr. Omar Saleh',     '+20 100 000 0012', 'male',   'doctor'),
    ('demo-doctor-yasmine', 'yasmine.khaled@demo.hms',  'Dr. Yasmine Khaled', '+20 100 000 0013', 'female', 'doctor'),
    ('demo-doctor-mona',    'mona.farouk@demo.hms',     'Dr. Mona Farouk',    '+20 100 000 0014', 'female', 'doctor'),
    ('demo-doctor-karim',   'karim.abdelrahman@demo.hms', 'Dr. Karim Abdelrahman', '+20 100 000 0015', 'male', 'doctor'),
    ('demo-doctor-sherif',  'sherif.wagdy@demo.hms',    'Dr. Sherif Wagdy',   '+20 100 000 0016', 'male',   'doctor'),
    ('demo-doctor-rania',   'rania.helmy@demo.hms',     'Dr. Rania Helmy',    '+20 100 000 0017', 'female', 'doctor'),
    ('demo-doctor-ahmed',   'ahmed.zaki@demo.hms',      'Dr. Ahmed Zaki',     '+20 100 000 0018', 'male',   'doctor'),
    ('demo-doctor-nadia',   'nadia.fouad@demo.hms',     'Dr. Nadia Fouad',    '+20 100 000 0019', 'female', 'doctor'),
    ('demo-reception-nour', 'nour.hassan@demo.hms',     'Nour Hassan',        '+20 100 000 0021', 'female', 'receptionist'),
    ('demo-admin-dina',     'dina.kamal@demo.hms',      'Dina Kamal',         '+20 100 000 0031', 'female', 'administrator'),
    ('demo-lab-tarek',      'tarek.samir@demo.hms',     'Tarek Samir',        '+20 100 000 0041', 'male',   'lab_technician');

INSERT INTO users (firebase_uid, email, full_name, phone, gender, role_id)
SELECT d.firebase_uid, d.email, d.full_name, d.phone, d.gender, r.id
FROM demo_users d
JOIN roles r ON r.code = d.role_code
ON CONFLICT (firebase_uid) DO UPDATE
SET email      = EXCLUDED.email,
    full_name  = EXCLUDED.full_name,
    phone      = EXCLUDED.phone,
    gender     = EXCLUDED.gender,
    role_id    = EXCLUDED.role_id,
    updated_at = now();

-- ---------------------------------------------------------------------------
-- Departments
-- ---------------------------------------------------------------------------

INSERT INTO departments (code, name, description, phone) VALUES
    ('CARD',  'Cardiology',     'Heart and vascular care.',              '+20 2 0000 1001'),
    ('DERM',  'Dermatology',    'Skin, hair, and nail care.',            '+20 2 0000 1002'),
    ('LAB',   'Laboratory',     'Clinical laboratory services.',         '+20 2 0000 1003'),
    ('ADMIN', 'Administration', 'Reception and hospital administration.','+20 2 0000 1004'),
    ('PED',   'Pediatrics',     'Care for infants, children, and teens.', '+20 2 0000 1005'),
    ('NEURO', 'Neurology',      'Brain, spine, and nerve disorders.',    '+20 2 0000 1006'),
    ('IM',    'Internal Medicine', 'Adult general and chronic care.',    '+20 2 0000 1007'),
    ('ORTHO', 'Orthopedics',    'Bones, joints, and sports injuries.',   '+20 2 0000 1008'),
    ('OPHTH', 'Ophthalmology',  'Eye and vision care.',                  '+20 2 0000 1009'),
    ('ENT',   'ENT',            'Ear, nose, and throat care.',           '+20 2 0000 1010')
ON CONFLICT (code) DO UPDATE
SET name        = EXCLUDED.name,
    description = EXCLUDED.description,
    phone       = EXCLUDED.phone,
    updated_at  = now();

-- ---------------------------------------------------------------------------
-- Staff and doctors
-- ---------------------------------------------------------------------------

INSERT INTO staff (user_id, staff_number, department_id, job_title, hired_on)
SELECT u.id, v.staff_number, d.id, v.job_title, v.hired_on::date
FROM (VALUES
    ('demo-doctor-hana',    'D-1001', 'CARD',  'Consultant Cardiologist',  '2023-02-01'),
    ('demo-doctor-omar',    'D-1002', 'DERM',  'Consultant Dermatologist', '2023-08-15'),
    ('demo-doctor-yasmine', 'D-1003', 'CARD',  'Registrar Cardiologist',   '2024-01-10'),
    ('demo-doctor-mona',    'D-1004', 'PED',   'Consultant Pediatrician',  '2022-09-01'),
    ('demo-doctor-karim',   'D-1005', 'NEURO', 'Consultant Neurologist',   '2023-04-17'),
    ('demo-doctor-sherif',  'D-1006', 'IM',    'Internal Medicine Specialist', '2024-02-05'),
    ('demo-doctor-rania',   'D-1007', 'ORTHO', 'Consultant Orthopedic Surgeon', '2021-10-11'),
    ('demo-doctor-ahmed',   'D-1008', 'OPHTH', 'Consultant Ophthalmologist', '2023-06-20'),
    ('demo-doctor-nadia',   'D-1009', 'ENT',   'ENT Specialist',           '2024-07-01'),
    ('demo-reception-nour', 'R-1001', 'ADMIN', 'Receptionist',             '2024-05-20'),
    ('demo-admin-dina',     'A-1001', 'ADMIN', 'Hospital Administrator',   '2022-11-01'),
    ('demo-lab-tarek',      'L-1001', 'LAB',   'Lab Technician',           '2024-03-12')
) AS v(uid, staff_number, dept_code, job_title, hired_on)
JOIN users u ON u.firebase_uid = v.uid
JOIN departments d ON d.code = v.dept_code
ON CONFLICT (user_id) DO UPDATE
SET staff_number  = EXCLUDED.staff_number,
    department_id = EXCLUDED.department_id,
    job_title     = EXCLUDED.job_title,
    hired_on      = EXCLUDED.hired_on,
    updated_at    = now();

INSERT INTO doctors (staff_id, specialty, license_number)
SELECT s.id, v.specialty, v.license_number
FROM (VALUES
    ('demo-doctor-hana',    'Cardiology',  'DEMO-LIC-1001'),
    ('demo-doctor-omar',    'Dermatology', 'DEMO-LIC-1002'),
    ('demo-doctor-yasmine', 'Cardiology',  'DEMO-LIC-1003'),
    ('demo-doctor-mona',    'Pediatrics',  'DEMO-LIC-1004'),
    ('demo-doctor-karim',   'Neurology',   'DEMO-LIC-1005'),
    ('demo-doctor-sherif',  'Internal Medicine', 'DEMO-LIC-1006'),
    ('demo-doctor-rania',   'Orthopedics', 'DEMO-LIC-1007'),
    ('demo-doctor-ahmed',   'Ophthalmology', 'DEMO-LIC-1008'),
    ('demo-doctor-nadia',   'ENT',         'DEMO-LIC-1009')
) AS v(uid, specialty, license_number)
JOIN users u ON u.firebase_uid = v.uid
JOIN staff s ON s.user_id = u.id
ON CONFLICT (staff_id) DO UPDATE
SET specialty      = EXCLUDED.specialty,
    license_number = EXCLUDED.license_number,
    updated_at     = now();

-- ---------------------------------------------------------------------------
-- Patients
-- ---------------------------------------------------------------------------

INSERT INTO patients (user_id, patient_number, date_of_birth, address,
                      emergency_contact_name, emergency_contact_relationship,
                      emergency_contact_phone)
SELECT u.id, v.patient_number, v.date_of_birth::date, v.address,
       v.ec_name, v.ec_relationship, v.ec_phone
FROM (VALUES
    ('demo-patient-mariam', 'P-1001', '1994-05-12', '12 Nile Street, Cairo',
     'Youssef Adel', 'Brother', '+20 100 000 0002'),
    ('demo-patient-salma', 'P-1002', '1988-09-23', '8 Garden City, Cairo',
     'Hassan Fathy', 'Father', '+20 100 000 0006'),
    ('demo-patient-youssef', 'P-1003', '1979-01-30', '31 Heliopolis, Cairo',
     'Mona Ibrahim', 'Sister', '+20 100 000 0007'),
    ('demo-patient-layla', 'P-1004', '2001-07-04', '5 Maadi, Cairo',
     'Samir Mansour', 'Father', '+20 100 000 0008'),
    ('demo-patient-khaled', 'P-1005', '1990-12-18', '19 Nasr City, Cairo',
     'Hala Nabil', 'Mother', '+20 100 000 0009')
) AS v(uid, patient_number, date_of_birth, address, ec_name, ec_relationship, ec_phone)
JOIN users u ON u.firebase_uid = v.uid
ON CONFLICT (user_id) DO UPDATE
SET patient_number                 = EXCLUDED.patient_number,
    date_of_birth                  = EXCLUDED.date_of_birth,
    address                        = EXCLUDED.address,
    emergency_contact_name         = EXCLUDED.emergency_contact_name,
    emergency_contact_relationship = EXCLUDED.emergency_contact_relationship,
    emergency_contact_phone        = EXCLUDED.emergency_contact_phone,
    updated_at                     = now();

-- ---------------------------------------------------------------------------
-- Weekly schedules (day_of_week 1 = Monday)
-- ---------------------------------------------------------------------------

INSERT INTO schedules (doctor_id, day_of_week, start_time, end_time, slot_minutes, valid_from)
SELECT d.id, v.day_of_week, v.start_time::time, v.end_time::time,
       v.slot_minutes, v.valid_from::date
FROM (VALUES
    ('demo-doctor-hana',    1, '09:00', '13:00', 30, '2026-12-01'),
    ('demo-doctor-hana',    3, '09:00', '12:00', 30, '2026-12-01'),
    ('demo-doctor-omar',    1, '10:00', '14:00', 20, '2026-12-01'),
    ('demo-doctor-omar',    4, '09:00', '12:00', 30, '2026-12-01'),
    ('demo-doctor-yasmine', 1, '14:00', '17:00', 30, '2026-12-01'),
    ('demo-doctor-yasmine', 2, '09:00', '12:00', 30, '2026-12-01'),
    ('demo-doctor-mona',    1, '09:00', '13:00', 30, '2026-12-01'),
    ('demo-doctor-mona',    3, '10:00', '13:00', 30, '2026-12-01'),
    ('demo-doctor-karim',   1, '10:00', '14:00', 30, '2026-12-01'),
    ('demo-doctor-karim',   2, '09:00', '12:00', 30, '2026-12-01'),
    ('demo-doctor-sherif',  1, '09:00', '12:00', 20, '2026-12-01'),
    ('demo-doctor-sherif',  4, '13:00', '16:00', 20, '2026-12-01'),
    ('demo-doctor-rania',   1, '12:00', '16:00', 30, '2026-12-01'),
    ('demo-doctor-rania',   3, '09:00', '12:00', 30, '2026-12-01'),
    ('demo-doctor-ahmed',   1, '09:00', '12:00', 20, '2026-12-01'),
    ('demo-doctor-ahmed',   2, '13:00', '16:00', 20, '2026-12-01'),
    ('demo-doctor-nadia',   1, '13:00', '17:00', 30, '2026-12-01'),
    ('demo-doctor-nadia',   4, '09:00', '12:00', 30, '2026-12-01')
) AS v(uid, day_of_week, start_time, end_time, slot_minutes, valid_from)
JOIN users u ON u.firebase_uid = v.uid
JOIN staff s ON s.user_id = u.id
JOIN doctors d ON d.staff_id = s.id
ON CONFLICT (doctor_id, day_of_week, start_time) WHERE is_active
DO UPDATE
SET end_time     = EXCLUDED.end_time,
    slot_minutes = EXCLUDED.slot_minutes,
    valid_from   = EXCLUDED.valid_from,
    updated_at   = now();

-- ---------------------------------------------------------------------------
-- Appointments: every status appears
-- ---------------------------------------------------------------------------

INSERT INTO appointments (patient_id, doctor_id, starts_at, ends_at, status, reason)
SELECT p.id, d.id, v.starts_at::timestamptz, v.ends_at::timestamptz,
       v.status, v.reason
FROM (VALUES
    ('demo-patient-mariam',  'demo-doctor-hana',    '2026-12-14 09:00+02', '2026-12-14 09:30+02', 'scheduled', 'Demo upcoming visit'),
    ('demo-patient-salma',   'demo-doctor-hana',    '2026-12-14 09:30+02', '2026-12-14 10:00+02', 'scheduled', 'Demo upcoming visit'),
    ('demo-patient-youssef', 'demo-doctor-omar',    '2026-12-14 10:00+02', '2026-12-14 10:20+02', 'scheduled', 'Demo upcoming visit'),
    ('demo-patient-layla',   'demo-doctor-yasmine', '2026-12-14 14:00+02', '2026-12-14 14:30+02', 'scheduled', 'Demo upcoming visit'),
    ('demo-patient-mariam',  'demo-doctor-hana',    '2026-12-07 10:00+02', '2026-12-07 10:30+02', 'completed', 'Demo completed visit'),
    ('demo-patient-khaled',  'demo-doctor-yasmine', '2026-12-08 11:00+02', '2026-12-08 11:30+02', 'cancelled', 'Demo cancelled visit'),
    ('demo-patient-youssef', 'demo-doctor-hana',    '2026-12-09 09:30+02', '2026-12-09 10:00+02', 'no_show',   'Demo missed visit')
) AS v(patient_uid, doctor_uid, starts_at, ends_at, status, reason)
JOIN users pu ON pu.firebase_uid = v.patient_uid
JOIN patients p ON p.user_id = pu.id
JOIN users du ON du.firebase_uid = v.doctor_uid
JOIN staff ds ON ds.user_id = du.id
JOIN doctors d ON d.staff_id = ds.id
WHERE NOT EXISTS (
    SELECT 1
    FROM appointments a
    WHERE a.doctor_id = d.id
      AND a.starts_at = v.starts_at::timestamptz
);

-- ---------------------------------------------------------------------------
-- Clinical record for the completed visit: encounter, prescription, lab order
-- ---------------------------------------------------------------------------

INSERT INTO encounters (patient_id, doctor_id, appointment_id, visit_date,
                        record_file_name, record_content_type,
                        record_storage_key, record_uploaded_at)
SELECT p.id, d.id, a.id, '2026-12-07',
       'visit-mariam-2026-12-07.pdf', 'application/pdf',
       'demo/records/visit-mariam-2026-12-07.pdf', '2026-12-07 11:00+02'
FROM users pu
JOIN patients p ON p.user_id = pu.id
JOIN users du ON du.firebase_uid = 'demo-doctor-hana'
JOIN staff ds ON ds.user_id = du.id
JOIN doctors d ON d.staff_id = ds.id
JOIN appointments a
  ON a.patient_id = p.id
 AND a.doctor_id = d.id
 AND a.starts_at = '2026-12-07 10:00+02'
WHERE pu.firebase_uid = 'demo-patient-mariam'
ON CONFLICT (appointment_id) DO UPDATE
SET patient_id          = EXCLUDED.patient_id,
    doctor_id           = EXCLUDED.doctor_id,
    visit_date          = EXCLUDED.visit_date,
    record_file_name    = EXCLUDED.record_file_name,
    record_content_type = EXCLUDED.record_content_type,
    record_storage_key  = EXCLUDED.record_storage_key,
    record_uploaded_at  = EXCLUDED.record_uploaded_at,
    updated_at          = now();

INSERT INTO prescriptions (encounter_id, prescribed_on)
SELECT e.id, '2026-12-07'
FROM encounters e
JOIN patients p ON p.id = e.patient_id
JOIN users u ON u.id = p.user_id
WHERE u.firebase_uid = 'demo-patient-mariam'
  AND e.visit_date = '2026-12-07'
  AND NOT EXISTS (
      SELECT 1 FROM prescriptions pr WHERE pr.encounter_id = e.id
  );

INSERT INTO prescription_items (prescription_id, medication, dosage, instructions)
SELECT pr.id, v.medication, v.dosage, v.instructions
FROM prescriptions pr
JOIN encounters e ON e.id = pr.encounter_id
JOIN patients p ON p.id = e.patient_id
JOIN users u ON u.id = p.user_id
CROSS JOIN (VALUES
    ('Amoxicillin', '500 mg', 'One capsule every 8 hours for 7 days'),
    ('Paracetamol', '1 g',    'When needed for fever, at most 4 a day')
) AS v(medication, dosage, instructions)
WHERE u.firebase_uid = 'demo-patient-mariam'
  AND e.visit_date = '2026-12-07'
  AND NOT EXISTS (
      SELECT 1
      FROM prescription_items i
      WHERE i.prescription_id = pr.id
        AND i.medication = v.medication
  );

INSERT INTO lab_tests (code, name) VALUES
    ('CBC',   'Complete Blood Count'),
    ('LFT',   'Liver Function Test'),
    ('LIPID', 'Lipid Profile')
ON CONFLICT (code) DO UPDATE
SET name       = EXCLUDED.name,
    updated_at = now();

INSERT INTO lab_orders (encounter_id, lab_test_id, ordered_at, status)
SELECT e.id, t.id, '2026-12-07 10:30+02', 'released'
FROM encounters e
JOIN patients p ON p.id = e.patient_id
JOIN users u ON u.id = p.user_id
JOIN lab_tests t ON t.code = 'CBC'
WHERE u.firebase_uid = 'demo-patient-mariam'
  AND e.visit_date = '2026-12-07'
  AND NOT EXISTS (
      SELECT 1
      FROM lab_orders lo
      WHERE lo.encounter_id = e.id
        AND lo.lab_test_id = t.id
  );

-- Re-running restores the demo state if someone changed the order status.
UPDATE lab_orders lo
SET status     = 'released',
    updated_at = now()
FROM encounters e
JOIN patients p ON p.id = e.patient_id
JOIN users u ON u.id = p.user_id
JOIN lab_tests t ON t.code = 'CBC'
WHERE lo.encounter_id = e.id
  AND lo.lab_test_id = t.id
  AND u.firebase_uid = 'demo-patient-mariam'
  AND e.visit_date = '2026-12-07'
  AND lo.ordered_at = '2026-12-07 10:30+02'
  AND lo.status <> 'released';

INSERT INTO lab_results (lab_order_id, uploaded_by_user_id, uploaded_at,
                         released_by_doctor_id, released_at,
                         result_file_name, result_content_type, result_storage_key)
SELECT lo.id, tech.id, '2026-12-08 12:00+02',
       doc.id, '2026-12-09 09:00+02',
       'cbc-mariam-2026-12-07.pdf', 'application/pdf',
       'demo/lab-results/cbc-mariam-2026-12-07.pdf'
FROM lab_orders lo
JOIN encounters e ON e.id = lo.encounter_id
JOIN patients p ON p.id = e.patient_id
JOIN users pu ON pu.id = p.user_id
JOIN lab_tests t ON t.id = lo.lab_test_id AND t.code = 'CBC'
JOIN users tech ON tech.firebase_uid = 'demo-lab-tarek'
JOIN users du ON du.firebase_uid = 'demo-doctor-hana'
JOIN staff ds ON ds.user_id = du.id
JOIN doctors doc ON doc.staff_id = ds.id
WHERE pu.firebase_uid = 'demo-patient-mariam'
  AND e.visit_date = '2026-12-07'
  AND lo.ordered_at = '2026-12-07 10:30+02'
ON CONFLICT (lab_order_id) DO UPDATE
SET uploaded_by_user_id   = EXCLUDED.uploaded_by_user_id,
    uploaded_at           = EXCLUDED.uploaded_at,
    released_by_doctor_id = EXCLUDED.released_by_doctor_id,
    released_at           = EXCLUDED.released_at,
    result_file_name      = EXCLUDED.result_file_name,
    result_content_type   = EXCLUDED.result_content_type,
    result_storage_key    = EXCLUDED.result_storage_key,
    updated_at            = now();

-- ---------------------------------------------------------------------------
-- Notifications for the demo patient
-- ---------------------------------------------------------------------------

INSERT INTO notifications (user_id, type, title, body, read_at, created_at)
SELECT u.id, v.type, v.title, v.body,
       v.read_at::timestamptz, v.created_at::timestamptz
FROM users u
CROSS JOIN (VALUES
    ('booking', 'Appointment confirmed',
     'Your visit with Dr. Hana Mostafa on 14 December at 09:00 is confirmed.',
     NULL, '2026-12-12 10:00+02'),
    ('lab_result', 'Lab result released',
     'Your Complete Blood Count result is ready to view.',
     '2026-12-09 18:00+02', '2026-12-09 09:05+02')
) AS v(type, title, body, read_at, created_at)
WHERE u.firebase_uid = 'demo-patient-mariam'
  AND NOT EXISTS (
      SELECT 1
      FROM notifications n
      WHERE n.user_id = u.id
        AND n.type = v.type
        AND n.title = v.title
  );

COMMIT;

\echo 'HOS-11 demo data loaded'
