-- Hospital Management System — core schema validation
--
-- Runs structural checks and every HOS-9 acceptance test against a freshly
-- created schema, including an exact check of the full 19-table inventory.
-- All fixtures are temporary: the script ends with ROLLBACK, so the database
-- is left exactly as it was.
--
--   psql -v ON_ERROR_STOP=1 -d hms -f database/tests/constraints_test.sql
--
-- A failed assertion raises an exception and exits non-zero.

\set ON_ERROR_STOP on

BEGIN;

CREATE FUNCTION pg_temp.expect_error(statement text, expected_state text, label text)
RETURNS void
LANGUAGE plpgsql
AS $fn$
DECLARE
    actual_state text;
BEGIN
    BEGIN
        EXECUTE statement;
    EXCEPTION WHEN OTHERS THEN
        GET STACKED DIAGNOSTICS actual_state = RETURNED_SQLSTATE;
        IF actual_state <> expected_state THEN
            RAISE EXCEPTION '%: expected SQLSTATE %, got %', label, expected_state, actual_state;
        END IF;
        RAISE NOTICE 'PASS (rejected %): %', expected_state, label;
        RETURN;
    END;

    RAISE EXCEPTION '%: expected SQLSTATE %, but the statement succeeded', label, expected_state;
END;
$fn$;

-- ---------------------------------------------------------------------------
-- Structural checks
-- ---------------------------------------------------------------------------

DO $$
DECLARE
    expected text[] := ARRAY[
        'roles', 'permissions', 'role_permissions', 'users', 'departments',
        'staff', 'doctors', 'patients', 'schedules', 'appointments',
        'queue_entries',
        'encounters', 'prescriptions', 'prescription_items', 'lab_tests',
        'lab_orders', 'lab_results', 'notifications', 'audit_logs'
    ];
    missing text;
    unexpected text;
    n integer;
BEGIN
    SELECT string_agg(t, ', ') INTO missing
    FROM unnest(expected) AS t
    WHERE to_regclass('public.' || t) IS NULL;
    IF missing IS NOT NULL THEN
        RAISE EXCEPTION 'missing tables: %', missing;
    END IF;

    SELECT string_agg(table_name, ', ' ORDER BY table_name) INTO unexpected
    FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_type = 'BASE TABLE'
      AND table_name <> ALL (expected);
    IF unexpected IS NOT NULL THEN
        RAISE EXCEPTION 'unexpected public tables: %', unexpected;
    END IF;

    SELECT count(*) INTO n
    FROM information_schema.tables
    WHERE table_schema = 'public' AND table_type = 'BASE TABLE';
    IF n <> 19 THEN
        RAISE EXCEPTION 'expected exactly 19 public tables, found %', n;
    END IF;

    SELECT count(*) INTO n
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name IN (
          'roles', 'permissions', 'role_permissions', 'users', 'departments',
          'staff', 'doctors', 'patients', 'schedules', 'appointments',
          'queue_entries'
      )
      AND column_name = 'id'
      AND is_identity = 'YES'
      AND identity_generation = 'ALWAYS'
      AND data_type = 'bigint';
    IF n <> 10 THEN
        RAISE EXCEPTION 'expected 10 bigint GENERATED ALWAYS identity ids, found %', n;
    END IF;

    SELECT count(*) INTO n
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND (column_name ILIKE '%password%'
           OR column_name ILIKE '%token%'
           OR column_name ILIKE '%session%'
           OR column_name ILIKE '%credential%');
    IF n <> 0 THEN
        RAISE EXCEPTION 'credential-like columns must not exist, found %', n;
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'btree_gist') THEN
        RAISE EXCEPTION 'btree_gist extension is missing';
    END IF;

    RAISE NOTICE 'PASS: exactly 19 expected tables, identity keys, no credential columns, btree_gist';
END $$;

DO $$
DECLARE
    def text;
BEGIN
    SELECT pg_get_constraintdef(c.oid) INTO def
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    WHERE t.relname = 'appointments'
      AND c.conname = 'appointments_no_doctor_overlap'
      AND c.contype = 'x';

    IF def IS NULL THEN
        RAISE EXCEPTION 'appointments_no_doctor_overlap exclusion constraint is missing';
    END IF;
    IF def NOT LIKE 'EXCLUDE USING gist%'
       OR position('doctor_id WITH =' in def) = 0
       OR position('tstzrange(starts_at, ends_at' in def) = 0
       OR position('WITH &&' in def) = 0
       OR position('status = ''scheduled''' in def) = 0
       OR position('[)' in def) = 0 THEN
        RAISE EXCEPTION 'unexpected exclusion constraint definition: %', def;
    END IF;

    RAISE NOTICE 'PASS: exclusion constraint %', def;
END $$;

DO $$
DECLARE
    missing text;
    def text;
BEGIN
    SELECT string_agg(i, ', ') INTO missing
    FROM unnest(ARRAY[
        'permissions_module_idx',
        'role_permissions_permission_idx',
        'users_role_gender_idx',
        'users_role_active_idx',
        'staff_department_id_idx',
        'schedules_doctor_day_start_key',
        'schedules_doctor_day_idx',
        'appointments_doctor_starts_idx',
        'appointments_patient_starts_idx',
        'appointments_no_doctor_overlap',
        'queue_entries_doctor_date_status_idx',
        'queue_entries_patient_date_idx'
    ]) AS i
    WHERE to_regclass('public.' || i) IS NULL;
    IF missing IS NOT NULL THEN
        RAISE EXCEPTION 'missing indexes: %', missing;
    END IF;

    SELECT indexdef INTO def FROM pg_indexes
    WHERE schemaname = 'public' AND indexname = 'users_role_active_idx';
    IF def NOT LIKE '%WHERE is_active%' THEN
        RAISE EXCEPTION 'users_role_active_idx must be partial: %', def;
    END IF;

    SELECT indexdef INTO def FROM pg_indexes
    WHERE schemaname = 'public' AND indexname = 'schedules_doctor_day_start_key';
    IF def NOT LIKE '%WHERE is_active%' OR def NOT LIKE 'CREATE UNIQUE INDEX%' THEN
        RAISE EXCEPTION 'schedules_doctor_day_start_key must be a partial unique index: %', def;
    END IF;

    RAISE NOTICE 'PASS: all named indexes and partial predicates';
END $$;

DO $$
DECLARE
    missing text;
BEGIN
    SELECT string_agg(
               expected.tbl || '.' || expected.con || ' delete=' || expected.action,
               ', '
           ) INTO missing
    FROM (VALUES
        ('role_permissions', 'role_permissions_role_id_fkey', 'c'),
        ('role_permissions', 'role_permissions_permission_id_fkey', 'c'),
        ('users', 'users_role_id_fkey', 'r'),
        ('staff', 'staff_user_id_fkey', 'r'),
        ('staff', 'staff_department_id_fkey', 'r'),
        ('doctors', 'doctors_staff_id_fkey', 'r'),
        ('patients', 'patients_user_id_fkey', 'r'),
        ('schedules', 'schedules_doctor_id_fkey', 'r'),
        ('appointments', 'appointments_patient_id_fkey', 'r'),
        ('appointments', 'appointments_doctor_id_fkey', 'r'),
        ('queue_entries', 'queue_entries_patient_id_fkey', 'r'),
        ('queue_entries', 'queue_entries_doctor_id_fkey', 'r'),
        ('queue_entries', 'queue_entries_appointment_fkey', 'r')
    ) AS expected(tbl, con, action)
    WHERE NOT EXISTS (
        SELECT 1
        FROM pg_constraint c
        JOIN pg_class t ON t.oid = c.conrelid
        WHERE t.relname = expected.tbl
          AND c.conname = expected.con
          AND c.contype = 'f'
          AND c.confdeltype = expected.action
    );
    IF missing IS NOT NULL THEN
        RAISE EXCEPTION 'missing or wrong foreign keys: %', missing;
    END IF;
END $$;

DO $$
DECLARE
    missing text;
BEGIN
    SELECT string_agg(x, ', ') INTO missing
    FROM unnest(ARRAY[
        'roles_code_key', 'permissions_code_key',
        'users_firebase_uid_key', 'users_email_key',
        'departments_code_key', 'departments_name_key',
        'staff_user_id_key', 'staff_staff_number_key',
        'doctors_staff_id_key', 'doctors_license_number_key',
        'patients_user_id_key', 'patients_patient_number_key',
        'appointments_id_patient_doctor_key',
        'queue_entries_appointment_id_key',
        'queue_entries_doctor_date_number_key'
    ]) AS x
    WHERE NOT EXISTS (
        SELECT 1
        FROM pg_constraint c
        JOIN pg_class t ON t.oid = c.conrelid
        WHERE t.relname IN (
            'roles', 'permissions', 'users', 'departments', 'staff', 'doctors',
            'patients', 'appointments', 'queue_entries'
        )
          AND c.conname = x
          AND c.contype = 'u'
    );
    IF missing IS NOT NULL THEN
        RAISE EXCEPTION 'missing unique constraints: %', missing;
    END IF;
END $$;

DO $$
DECLARE
    missing text;
BEGIN
    SELECT string_agg(x, ', ') INTO missing
    FROM unnest(ARRAY[
        'roles_code_check', 'permissions_code_check',
        'users_email_lowercase_check', 'users_gender_check',
        'patients_emergency_contact_check',
        'schedules_day_of_week_check', 'schedules_time_order_check',
        'schedules_slot_minutes_check', 'schedules_validity_check',
        'appointments_time_order_check', 'appointments_status_check',
        'queue_entries_queue_number_check', 'queue_entries_status_check',
        'queue_entries_called_at_check', 'queue_entries_completed_at_check'
    ]) AS x
    WHERE NOT EXISTS (
        SELECT 1
        FROM pg_constraint c
        JOIN pg_class t ON t.oid = c.conrelid
        WHERE t.relname IN (
            'roles', 'permissions', 'users', 'patients', 'schedules',
            'appointments', 'queue_entries'
        )
          AND c.conname = x
          AND c.contype = 'c'
    );
    IF missing IS NOT NULL THEN
        RAISE EXCEPTION 'missing check constraints: %', missing;
    END IF;
END $$;

-- ---------------------------------------------------------------------------
-- Fixtures (temporary; removed by ROLLBACK)
-- ---------------------------------------------------------------------------

CREATE TEMP TABLE ids (
    name text PRIMARY KEY,
    id   bigint NOT NULL
) ON COMMIT DROP;

INSERT INTO roles (code, name, is_system) VALUES
    ('t_patient', 'Test Patient', true),
    ('t_doctor',  'Test Doctor',  true),
    ('t_other',   'Test Other',   false);

INSERT INTO ids SELECT 'role_patient', id FROM roles WHERE code = 't_patient';
INSERT INTO ids SELECT 'role_doctor',  id FROM roles WHERE code = 't_doctor';
INSERT INTO ids SELECT 'role_other',   id FROM roles WHERE code = 't_other';

INSERT INTO permissions (code, module) VALUES
    ('test.read', 'test'),
    ('test.write', 'test');

INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r, permissions p
WHERE (r.code = 't_patient' AND p.code = 'test.read')
   OR (r.code = 't_other'   AND p.code = 'test.write');

INSERT INTO users (firebase_uid, email, full_name, phone, gender, role_id) VALUES
    ('uid-p1', 'p1@example.test', 'Patient One',   '+201000000001', 'female',
     (SELECT id FROM ids WHERE name = 'role_patient')),
    ('uid-p2', 'p2@example.test', 'Patient Two',   '+201000000002', NULL,
     (SELECT id FROM ids WHERE name = 'role_patient')),
    ('uid-p3', 'p3@example.test', 'Patient Three', '+201000000003', 'male',
     (SELECT id FROM ids WHERE name = 'role_patient')),
    ('uid-p4', 'p4@example.test', 'Patient Four',  '+201000000004', 'other',
     (SELECT id FROM ids WHERE name = 'role_patient')),
    ('uid-d1', 'd1@example.test', 'Doctor One',    '+201000000011', 'male',
     (SELECT id FROM ids WHERE name = 'role_doctor')),
    ('uid-d2', 'd2@example.test', 'Doctor Two',    '+201000000012', 'female',
     (SELECT id FROM ids WHERE name = 'role_doctor')),
    ('uid-d3', 'd3@example.test', 'Doctor Three',  '+201000000013', NULL,
     (SELECT id FROM ids WHERE name = 'role_doctor'));

INSERT INTO ids SELECT 'user_p1', id FROM users WHERE firebase_uid = 'uid-p1';
INSERT INTO ids SELECT 'user_p2', id FROM users WHERE firebase_uid = 'uid-p2';
INSERT INTO ids SELECT 'user_p3', id FROM users WHERE firebase_uid = 'uid-p3';
INSERT INTO ids SELECT 'user_p4', id FROM users WHERE firebase_uid = 'uid-p4';
INSERT INTO ids SELECT 'user_d1', id FROM users WHERE firebase_uid = 'uid-d1';
INSERT INTO ids SELECT 'user_d2', id FROM users WHERE firebase_uid = 'uid-d2';
INSERT INTO ids SELECT 'user_d3', id FROM users WHERE firebase_uid = 'uid-d3';

INSERT INTO departments (code, name) VALUES ('TDEPT', 'Test Department');
INSERT INTO ids SELECT 'dept', id FROM departments WHERE code = 'TDEPT';

INSERT INTO patients (user_id, patient_number) VALUES
    ((SELECT id FROM ids WHERE name = 'user_p1'), 'P-001'),
    ((SELECT id FROM ids WHERE name = 'user_p2'), 'P-002'),
    ((SELECT id FROM ids WHERE name = 'user_p3'), 'P-003');

INSERT INTO ids SELECT 'patient_1', id FROM patients WHERE patient_number = 'P-001';
INSERT INTO ids SELECT 'patient_2', id FROM patients WHERE patient_number = 'P-002';
INSERT INTO ids SELECT 'patient_3', id FROM patients WHERE patient_number = 'P-003';

INSERT INTO staff (user_id, staff_number, department_id, job_title) VALUES
    ((SELECT id FROM ids WHERE name = 'user_d1'), 'S-001',
     (SELECT id FROM ids WHERE name = 'dept'), 'Consultant'),
    ((SELECT id FROM ids WHERE name = 'user_d2'), 'S-002',
     (SELECT id FROM ids WHERE name = 'dept'), 'Registrar'),
    ((SELECT id FROM ids WHERE name = 'user_d3'), 'S-003', NULL, 'Intern');

INSERT INTO ids SELECT 'staff_1', id FROM staff WHERE staff_number = 'S-001';
INSERT INTO ids SELECT 'staff_2', id FROM staff WHERE staff_number = 'S-002';
INSERT INTO ids SELECT 'staff_3', id FROM staff WHERE staff_number = 'S-003';

INSERT INTO doctors (staff_id, specialty, license_number) VALUES
    ((SELECT id FROM ids WHERE name = 'staff_1'), 'Cardiology', 'LIC-001'),
    ((SELECT id FROM ids WHERE name = 'staff_2'), 'Dermatology', NULL),
    ((SELECT id FROM ids WHERE name = 'staff_3'), 'Neurology', NULL);

INSERT INTO ids SELECT 'doctor_1', id FROM doctors
WHERE staff_id = (SELECT id FROM ids WHERE name = 'staff_1');
INSERT INTO ids SELECT 'doctor_2', id FROM doctors
WHERE staff_id = (SELECT id FROM ids WHERE name = 'staff_2');
INSERT INTO ids SELECT 'doctor_3', id FROM doctors
WHERE staff_id = (SELECT id FROM ids WHERE name = 'staff_3');

INSERT INTO schedules
    (doctor_id, day_of_week, start_time, end_time, slot_minutes, valid_from)
VALUES
    ((SELECT id FROM ids WHERE name = 'doctor_1'), 1, '09:00', '12:00', 30, '2026-12-01');

INSERT INTO ids SELECT 'schedule_1', id FROM schedules
WHERE doctor_id = (SELECT id FROM ids WHERE name = 'doctor_1')
  AND day_of_week = 1;

INSERT INTO appointments
    (patient_id, doctor_id, starts_at, ends_at, status, reason)
VALUES
    ((SELECT id FROM ids WHERE name = 'patient_1'),
     (SELECT id FROM ids WHERE name = 'doctor_1'),
     '2026-12-14 09:00+00', '2026-12-14 09:30+00', 'scheduled', 'A'),
    ((SELECT id FROM ids WHERE name = 'patient_2'),
     (SELECT id FROM ids WHERE name = 'doctor_2'),
     '2026-12-14 09:00+00', '2026-12-14 09:30+00', 'scheduled', 'B'),
    ((SELECT id FROM ids WHERE name = 'patient_2'),
     (SELECT id FROM ids WHERE name = 'doctor_1'),
     '2026-12-14 09:15+00', '2026-12-14 09:45+00', 'cancelled', 'C'),
    ((SELECT id FROM ids WHERE name = 'patient_3'),
     (SELECT id FROM ids WHERE name = 'doctor_1'),
     '2026-12-14 09:15+00', '2026-12-14 09:45+00', 'no_show', 'D'),
    ((SELECT id FROM ids WHERE name = 'patient_3'),
     (SELECT id FROM ids WHERE name = 'doctor_1'),
     '2026-12-14 09:15+00', '2026-12-14 09:45+00', 'completed', 'E'),
    ((SELECT id FROM ids WHERE name = 'patient_2'),
     (SELECT id FROM ids WHERE name = 'doctor_1'),
     '2026-12-14 09:30+00', '2026-12-14 10:00+00', 'scheduled', 'F');

INSERT INTO ids SELECT 'appt_a', id FROM appointments WHERE reason = 'A';
INSERT INTO ids SELECT 'appt_b', id FROM appointments WHERE reason = 'B';
INSERT INTO ids SELECT 'appt_c', id FROM appointments WHERE reason = 'C';
INSERT INTO ids SELECT 'appt_d', id FROM appointments WHERE reason = 'D';
INSERT INTO ids SELECT 'appt_e', id FROM appointments WHERE reason = 'E';
INSERT INTO ids SELECT 'appt_f', id FROM appointments WHERE reason = 'F';

-- ---------------------------------------------------------------------------
-- roles
-- ---------------------------------------------------------------------------

SELECT pg_temp.expect_error(
    $$INSERT INTO roles (code, name) VALUES ('t_patient', 'Duplicate')$$,
    '23505', 'roles.code unique');

SELECT pg_temp.expect_error(
    $$INSERT INTO roles (code, name) VALUES ('Bad Code', 'Bad')$$,
    '23514', 'roles.code format');

SELECT pg_temp.expect_error(
    $$INSERT INTO roles (id, code, name) VALUES (999, 't_explicit', 'Explicit')$$,
    '428C9', 'roles.id is GENERATED ALWAYS');

INSERT INTO roles (code, name) VALUES ('t_default', 'Default Role');

DO $$
DECLARE r record;
BEGIN
    SELECT * INTO r FROM roles WHERE code = 't_default';
    IF r.is_system IS DISTINCT FROM false THEN
        RAISE EXCEPTION 'roles.is_system default is not false';
    END IF;
    IF r.created_at IS NULL OR r.updated_at IS NULL THEN
        RAISE EXCEPTION 'roles timestamps have no default';
    END IF;
    RAISE NOTICE 'PASS: roles defaults';
END $$;

-- ---------------------------------------------------------------------------
-- permissions
-- ---------------------------------------------------------------------------

SELECT pg_temp.expect_error(
    $$INSERT INTO permissions (code, module) VALUES ('test.read', 'test')$$,
    '23505', 'permissions.code unique');

SELECT pg_temp.expect_error(
    $$INSERT INTO permissions (code, module) VALUES ('nodot', 'test')$$,
    '23514', 'permissions.code requires module.action');

SELECT pg_temp.expect_error(
    $$INSERT INTO permissions (code, module) VALUES ('a.b.c', 'test')$$,
    '23514', 'permissions.code rejects three segments');

-- ---------------------------------------------------------------------------
-- role_permissions
-- ---------------------------------------------------------------------------

SELECT pg_temp.expect_error(
    $$INSERT INTO role_permissions (role_id, permission_id)
      SELECT r.id, p.id FROM roles r, permissions p
      WHERE r.code = 't_patient' AND p.code = 'test.read'$$,
    '23505', 'role_permissions composite primary key');

SELECT pg_temp.expect_error(
    $$INSERT INTO role_permissions (role_id, permission_id)
      VALUES (999999, (SELECT id FROM permissions WHERE code = 'test.read'))$$,
    '23503', 'role_permissions.role_id foreign key');

SELECT pg_temp.expect_error(
    $$INSERT INTO role_permissions (role_id, permission_id)
      VALUES ((SELECT id FROM roles WHERE code = 't_patient'), 999999)$$,
    '23503', 'role_permissions.permission_id foreign key');

INSERT INTO roles (code, name) VALUES ('t_cascade', 'Cascade Role');
INSERT INTO ids SELECT 'role_cascade', id FROM roles WHERE code = 't_cascade';
INSERT INTO role_permissions (role_id, permission_id)
SELECT (SELECT id FROM ids WHERE name = 'role_cascade'), id
FROM permissions WHERE code = 'test.read';
DELETE FROM roles WHERE id = (SELECT id FROM ids WHERE name = 'role_cascade');

DO $$
DECLARE n integer;
BEGIN
    SELECT count(*) INTO n FROM role_permissions
    WHERE role_id = (SELECT id FROM ids WHERE name = 'role_cascade');
    IF n <> 0 THEN
        RAISE EXCEPTION 'role delete did not cascade its grants';
    END IF;
    RAISE NOTICE 'PASS: role delete cascades grants';
END $$;

INSERT INTO permissions (code, module) VALUES ('test.cascade', 'test');
INSERT INTO ids SELECT 'perm_cascade', id FROM permissions WHERE code = 'test.cascade';
INSERT INTO role_permissions (role_id, permission_id)
SELECT (SELECT id FROM ids WHERE name = 'role_other'), id
FROM permissions WHERE code = 'test.cascade';
DELETE FROM permissions WHERE id = (SELECT id FROM ids WHERE name = 'perm_cascade');

DO $$
DECLARE n integer;
BEGIN
    SELECT count(*) INTO n FROM role_permissions
    WHERE permission_id = (SELECT id FROM ids WHERE name = 'perm_cascade');
    IF n <> 0 THEN
        RAISE EXCEPTION 'permission delete did not cascade its grants';
    END IF;
    RAISE NOTICE 'PASS: permission delete cascades grants';
END $$;

-- ---------------------------------------------------------------------------
-- users
-- ---------------------------------------------------------------------------

SELECT pg_temp.expect_error(
    $$INSERT INTO users (firebase_uid, email, full_name, phone, role_id)
      VALUES ('uid-p1', 'other@example.test', 'Other', '1',
              (SELECT id FROM roles WHERE code = 't_patient'))$$,
    '23505', 'users.firebase_uid unique');

SELECT pg_temp.expect_error(
    $$INSERT INTO users (firebase_uid, email, full_name, phone, role_id)
      VALUES ('uid-other', 'p1@example.test', 'Other', '1',
              (SELECT id FROM roles WHERE code = 't_patient'))$$,
    '23505', 'users.email unique');

SELECT pg_temp.expect_error(
    $$UPDATE users SET email = 'P1@Example.test'
      WHERE id = (SELECT id FROM ids WHERE name = 'user_p1')$$,
    '23514', 'users.email must be lowercase');

SELECT pg_temp.expect_error(
    $$UPDATE users SET gender = 'x'
      WHERE id = (SELECT id FROM ids WHERE name = 'user_p1')$$,
    '23514', 'users.gender domain');

SELECT pg_temp.expect_error(
    $$INSERT INTO users (firebase_uid, full_name, phone, role_id)
      VALUES ('uid-noemail', 'No Email', '1',
              (SELECT id FROM roles WHERE code = 't_patient'))$$,
    '23502', 'users.email NOT NULL');

SELECT pg_temp.expect_error(
    $$INSERT INTO users (firebase_uid, email, full_name, phone, role_id)
      VALUES ('uid-badrole', 'badrole@example.test', 'Bad', '1', 999999)$$,
    '23503', 'users.role_id foreign key');

INSERT INTO users (firebase_uid, email, full_name, phone, role_id)
VALUES ('uid-default', 'default@example.test', 'Default', '1',
        (SELECT id FROM roles WHERE code = 't_patient'));

DO $$
DECLARE u record;
BEGIN
    SELECT * INTO u FROM users WHERE firebase_uid = 'uid-default';
    IF u.is_active IS DISTINCT FROM true THEN
        RAISE EXCEPTION 'users.is_active default is not true';
    END IF;
    IF u.created_at IS NULL OR u.updated_at IS NULL THEN
        RAISE EXCEPTION 'users timestamps have no default';
    END IF;
    RAISE NOTICE 'PASS: users defaults and nullable gender';
END $$;

-- ---------------------------------------------------------------------------
-- departments, staff, doctors, patients
-- ---------------------------------------------------------------------------

SELECT pg_temp.expect_error(
    $$INSERT INTO departments (code, name) VALUES ('TDEPT', 'Other Name')$$,
    '23505', 'departments.code unique');

SELECT pg_temp.expect_error(
    $$INSERT INTO departments (code, name) VALUES ('TDEPT2', 'Test Department')$$,
    '23505', 'departments.name unique');

SELECT pg_temp.expect_error(
    $$INSERT INTO staff (user_id, staff_number)
      VALUES ((SELECT id FROM ids WHERE name = 'user_d1'), 'S-999')$$,
    '23505', 'staff.user_id unique');

SELECT pg_temp.expect_error(
    $$INSERT INTO staff (user_id, staff_number)
      VALUES ((SELECT id FROM ids WHERE name = 'user_d3'), 'S-001')$$,
    '23505', 'staff.staff_number unique');

SELECT pg_temp.expect_error(
    $$INSERT INTO staff (user_id, staff_number, department_id)
      VALUES ((SELECT id FROM ids WHERE name = 'user_p4'), 'S-998', 999999)$$,
    '23503', 'staff.department_id foreign key');

SELECT pg_temp.expect_error(
    $$INSERT INTO doctors (staff_id, specialty)
      VALUES ((SELECT id FROM ids WHERE name = 'staff_1'), 'Duplicate')$$,
    '23505', 'doctors.staff_id unique');

SELECT pg_temp.expect_error(
    $$UPDATE doctors SET license_number = 'LIC-001'
      WHERE id = (SELECT id FROM ids WHERE name = 'doctor_2')$$,
    '23505', 'doctors.license_number unique');

DO $$
DECLARE n integer;
BEGIN
    SELECT count(*) INTO n FROM doctors WHERE license_number IS NULL;
    IF n <> 2 THEN
        RAISE EXCEPTION 'multiple NULL license numbers should be allowed, found %', n;
    END IF;
    RAISE NOTICE 'PASS: multiple NULL license numbers allowed';
END $$;

SELECT pg_temp.expect_error(
    $$INSERT INTO patients (user_id, patient_number)
      VALUES ((SELECT id FROM ids WHERE name = 'user_p1'), 'P-999')$$,
    '23505', 'patients.user_id unique');

SELECT pg_temp.expect_error(
    $$INSERT INTO patients (user_id, patient_number)
      VALUES ((SELECT id FROM ids WHERE name = 'user_p4'), 'P-001')$$,
    '23505', 'patients.patient_number unique');

SELECT pg_temp.expect_error(
    $$UPDATE patients SET emergency_contact_name = 'Contact'
      WHERE id = (SELECT id FROM ids WHERE name = 'patient_1')$$,
    '23514', 'patients emergency contact all-or-nothing (one of three)');

UPDATE patients
SET emergency_contact_name = 'Contact',
    emergency_contact_relationship = 'Sibling',
    emergency_contact_phone = '+201000000099'
WHERE id = (SELECT id FROM ids WHERE name = 'patient_1');

SELECT pg_temp.expect_error(
    $$UPDATE patients SET emergency_contact_relationship = NULL
      WHERE id = (SELECT id FROM ids WHERE name = 'patient_1')$$,
    '23514', 'patients emergency contact all-or-nothing (two of three)');

-- ---------------------------------------------------------------------------
-- schedules
-- ---------------------------------------------------------------------------

SELECT pg_temp.expect_error(
    $$INSERT INTO schedules (doctor_id, day_of_week, start_time, end_time, slot_minutes, valid_from)
      VALUES ((SELECT id FROM ids WHERE name = 'doctor_1'), 0, '13:00', '14:00', 30, '2026-12-01')$$,
    '23514', 'schedules.day_of_week lower bound');

SELECT pg_temp.expect_error(
    $$INSERT INTO schedules (doctor_id, day_of_week, start_time, end_time, slot_minutes, valid_from)
      VALUES ((SELECT id FROM ids WHERE name = 'doctor_1'), 8, '13:00', '14:00', 30, '2026-12-01')$$,
    '23514', 'schedules.day_of_week upper bound');

SELECT pg_temp.expect_error(
    $$INSERT INTO schedules (doctor_id, day_of_week, start_time, end_time, slot_minutes, valid_from)
      VALUES ((SELECT id FROM ids WHERE name = 'doctor_1'), 2, '09:00', '09:00', 30, '2026-12-01')$$,
    '23514', 'schedules.end_time > start_time');

SELECT pg_temp.expect_error(
    $$INSERT INTO schedules (doctor_id, day_of_week, start_time, end_time, slot_minutes, valid_from)
      VALUES ((SELECT id FROM ids WHERE name = 'doctor_1'), 2, '09:00', '10:00', 4, '2026-12-01')$$,
    '23514', 'schedules.slot_minutes lower bound');

SELECT pg_temp.expect_error(
    $$INSERT INTO schedules (doctor_id, day_of_week, start_time, end_time, slot_minutes, valid_from)
      VALUES ((SELECT id FROM ids WHERE name = 'doctor_1'), 2, '09:00', '10:00', 241, '2026-12-01')$$,
    '23514', 'schedules.slot_minutes upper bound');

SELECT pg_temp.expect_error(
    $$INSERT INTO schedules (doctor_id, day_of_week, start_time, end_time, slot_minutes, valid_from, valid_to)
      VALUES ((SELECT id FROM ids WHERE name = 'doctor_1'), 2, '09:00', '10:00', 30, '2026-12-10', '2026-12-09')$$,
    '23514', 'schedules.valid_to >= valid_from');

SELECT pg_temp.expect_error(
    $$INSERT INTO schedules (doctor_id, day_of_week, start_time, end_time, slot_minutes, valid_from)
      VALUES ((SELECT id FROM ids WHERE name = 'doctor_1'), 1, '09:00', '12:00', 30, '2026-12-01')$$,
    '23505', 'schedules active window unique');

INSERT INTO schedules
    (doctor_id, day_of_week, start_time, end_time, slot_minutes, valid_from, is_active)
VALUES
    ((SELECT id FROM ids WHERE name = 'doctor_1'), 1, '09:00', '12:00', 30, '2026-12-01', false);

INSERT INTO ids SELECT 'schedule_inactive', id FROM schedules
WHERE doctor_id = (SELECT id FROM ids WHERE name = 'doctor_1')
  AND day_of_week = 1 AND is_active = false;

SELECT pg_temp.expect_error(
    $$UPDATE schedules SET is_active = true
      WHERE id = (SELECT id FROM ids WHERE name = 'schedule_inactive')$$,
    '23505', 'schedules reactivating a duplicate window');

INSERT INTO schedules
    (doctor_id, day_of_week, start_time, end_time, slot_minutes, valid_from)
VALUES
    ((SELECT id FROM ids WHERE name = 'doctor_1'), 3, '09:00', '10:00', 5, '2026-12-01'),
    ((SELECT id FROM ids WHERE name = 'doctor_1'), 4, '09:00', '10:00', 240, '2026-12-01'),
    ((SELECT id FROM ids WHERE name = 'doctor_1'), 7, '09:00', '10:00', 30, '2026-12-01');

-- ---------------------------------------------------------------------------
-- appointments: double-booking guard
-- ---------------------------------------------------------------------------

SELECT pg_temp.expect_error(
    $$INSERT INTO appointments (patient_id, doctor_id, starts_at, ends_at)
      VALUES ((SELECT id FROM ids WHERE name = 'patient_1'),
              (SELECT id FROM ids WHERE name = 'doctor_1'),
              '2026-12-16 09:00+00', '2026-12-16 09:00+00')$$,
    '23514', 'appointments.ends_at > starts_at (equal)');

SELECT pg_temp.expect_error(
    $$INSERT INTO appointments (patient_id, doctor_id, starts_at, ends_at)
      VALUES ((SELECT id FROM ids WHERE name = 'patient_1'),
              (SELECT id FROM ids WHERE name = 'doctor_1'),
              '2026-12-16 09:30+00', '2026-12-16 09:00+00')$$,
    '23514', 'appointments.ends_at > starts_at (reversed)');

SELECT pg_temp.expect_error(
    $$INSERT INTO appointments (patient_id, doctor_id, starts_at, ends_at, status)
      VALUES ((SELECT id FROM ids WHERE name = 'patient_1'),
              (SELECT id FROM ids WHERE name = 'doctor_1'),
              '2026-12-16 09:00+00', '2026-12-16 09:30+00', 'checked_in')$$,
    '23514', 'appointments.status domain');

SELECT pg_temp.expect_error(
    $$INSERT INTO appointments (patient_id, doctor_id, ends_at)
      VALUES ((SELECT id FROM ids WHERE name = 'patient_1'),
              (SELECT id FROM ids WHERE name = 'doctor_1'),
              '2026-12-16 09:30+00')$$,
    '23502', 'appointments.starts_at NOT NULL');

SELECT pg_temp.expect_error(
    $$INSERT INTO appointments (patient_id, doctor_id, starts_at, ends_at)
      VALUES ((SELECT id FROM ids WHERE name = 'patient_1'),
              (SELECT id FROM ids WHERE name = 'doctor_1'),
              '2026-12-14 09:10+00', '2026-12-14 09:20+00')$$,
    '23P01', 'overlapping scheduled appointment is rejected');

SELECT pg_temp.expect_error(
    $$INSERT INTO appointments (patient_id, doctor_id, starts_at, ends_at)
      VALUES ((SELECT id FROM ids WHERE name = 'patient_1'),
              (SELECT id FROM ids WHERE name = 'doctor_1'),
              '2026-12-14 09:00+00', '2026-12-14 10:00+00')$$,
    '23P01', 'scheduled appointment containing another is rejected');

SELECT pg_temp.expect_error(
    $$UPDATE appointments SET status = 'scheduled'
      WHERE id = (SELECT id FROM ids WHERE name = 'appt_c')$$,
    '23P01', 'cancelled appointment cannot return to scheduled over an active booking');

UPDATE appointments SET status = 'cancelled'
WHERE id = (SELECT id FROM ids WHERE name = 'appt_a');

INSERT INTO appointments (patient_id, doctor_id, starts_at, ends_at, reason)
VALUES ((SELECT id FROM ids WHERE name = 'patient_1'),
        (SELECT id FROM ids WHERE name = 'doctor_1'),
        '2026-12-14 09:00+00', '2026-12-14 09:30+00', 'G');

INSERT INTO ids SELECT 'appt_g', id FROM appointments WHERE reason = 'G';

SELECT pg_temp.expect_error(
    $$UPDATE appointments SET status = 'scheduled'
      WHERE id = (SELECT id FROM ids WHERE name = 'appt_c')$$,
    '23P01', 'cancelled appointment still cannot overlap a rebooked slot');

SELECT pg_temp.expect_error(
    $$UPDATE appointments SET status = 'scheduled'
      WHERE id = (SELECT id FROM ids WHERE name = 'appt_d')$$,
    '23P01', 'no-show appointment cannot return to scheduled over an active booking');

SELECT pg_temp.expect_error(
    $$UPDATE appointments SET status = 'scheduled'
      WHERE id = (SELECT id FROM ids WHERE name = 'appt_e')$$,
    '23P01', 'completed appointment cannot return to scheduled over an active booking');

SELECT pg_temp.expect_error(
    $$UPDATE appointments
      SET starts_at = '2026-12-14 09:00+00', ends_at = '2026-12-14 10:00+00'
      WHERE id = (SELECT id FROM ids WHERE name = 'appt_f')$$,
    '23P01', 'rescheduling into an occupied range is rejected');

INSERT INTO appointments (patient_id, doctor_id, starts_at, ends_at, reason)
VALUES ((SELECT id FROM ids WHERE name = 'patient_1'),
        (SELECT id FROM ids WHERE name = 'doctor_1'),
        '2026-12-15 09:00+00', '2026-12-15 09:30+00', 'H');

INSERT INTO ids SELECT 'appt_h', id FROM appointments WHERE reason = 'H';

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM appointments
        WHERE patient_id = (SELECT id FROM ids WHERE name = 'patient_2')
          AND doctor_id = (SELECT id FROM ids WHERE name = 'doctor_2')
          AND starts_at = '2026-12-14 09:00+00'
    ) THEN
        RAISE EXCEPTION 'different doctors must be allowed to share a time';
    END IF;
    IF NOT EXISTS (
        SELECT 1 FROM appointments WHERE reason = 'H'
    ) THEN
        RAISE EXCEPTION 'same doctor on a different day must be allowed';
    END IF;
    RAISE NOTICE 'PASS: adjacent, different-doctor, different-day, cancelled, no-show and completed slots';
END $$;

-- ---------------------------------------------------------------------------
-- queue_entries
-- ---------------------------------------------------------------------------

INSERT INTO queue_entries (appointment_id, patient_id, doctor_id, queue_date, queue_number)
VALUES ((SELECT id FROM ids WHERE name = 'appt_g'),
        (SELECT id FROM ids WHERE name = 'patient_1'),
        (SELECT id FROM ids WHERE name = 'doctor_1'),
        '2026-12-14', 1);

INSERT INTO ids SELECT 'queue_g', id FROM queue_entries
WHERE appointment_id = (SELECT id FROM ids WHERE name = 'appt_g');

SELECT pg_temp.expect_error(
    $$INSERT INTO queue_entries (appointment_id, patient_id, doctor_id, queue_date, queue_number)
      VALUES ((SELECT id FROM ids WHERE name = 'appt_g'),
              (SELECT id FROM ids WHERE name = 'patient_1'),
              (SELECT id FROM ids WHERE name = 'doctor_1'),
              '2026-12-14', 2)$$,
    '23505', 'queue_entries one ticket per appointment');

SELECT pg_temp.expect_error(
    $$INSERT INTO queue_entries (patient_id, doctor_id, queue_date, queue_number)
      VALUES ((SELECT id FROM ids WHERE name = 'patient_2'),
              (SELECT id FROM ids WHERE name = 'doctor_1'),
              '2026-12-14', 1)$$,
    '23505', 'queue_entries doctor/date/number unique');

SELECT pg_temp.expect_error(
    $$INSERT INTO queue_entries (patient_id, doctor_id, queue_date, queue_number)
      VALUES ((SELECT id FROM ids WHERE name = 'patient_2'),
              (SELECT id FROM ids WHERE name = 'doctor_1'),
              '2026-12-18', 0)$$,
    '23514', 'queue_entries.queue_number > 0 (zero)');

SELECT pg_temp.expect_error(
    $$INSERT INTO queue_entries (patient_id, doctor_id, queue_date, queue_number)
      VALUES ((SELECT id FROM ids WHERE name = 'patient_2'),
              (SELECT id FROM ids WHERE name = 'doctor_1'),
              '2026-12-18', -1)$$,
    '23514', 'queue_entries.queue_number > 0 (negative)');

SELECT pg_temp.expect_error(
    $$INSERT INTO queue_entries (patient_id, doctor_id, queue_date, queue_number, status)
      VALUES ((SELECT id FROM ids WHERE name = 'patient_2'),
              (SELECT id FROM ids WHERE name = 'doctor_1'),
              '2026-12-18', 1, 'checked_in')$$,
    '23514', 'queue_entries.status domain');

SELECT pg_temp.expect_error(
    $$INSERT INTO queue_entries
        (patient_id, doctor_id, queue_date, queue_number, status, checked_in_at, called_at)
      VALUES ((SELECT id FROM ids WHERE name = 'patient_2'),
              (SELECT id FROM ids WHERE name = 'doctor_1'),
              '2026-12-16', 90, 'called', '2026-12-16 10:00+00', '2026-12-16 09:59+00')$$,
    '23514', 'queue_entries.called_at >= checked_in_at');

SELECT pg_temp.expect_error(
    $$INSERT INTO queue_entries
        (patient_id, doctor_id, queue_date, queue_number, status, checked_in_at, completed_at)
      VALUES ((SELECT id FROM ids WHERE name = 'patient_2'),
              (SELECT id FROM ids WHERE name = 'doctor_1'),
              '2026-12-16', 91, 'completed', '2026-12-16 10:00+00', '2026-12-16 09:59+00')$$,
    '23514', 'queue_entries.completed_at >= checked_in_at');

SELECT pg_temp.expect_error(
    $$INSERT INTO queue_entries (appointment_id, patient_id, doctor_id, queue_date, queue_number)
      VALUES ((SELECT id FROM ids WHERE name = 'appt_h'),
              (SELECT id FROM ids WHERE name = 'patient_2'),
              (SELECT id FROM ids WHERE name = 'doctor_1'),
              '2026-12-15', 6)$$,
    '23503', 'queue_entries composite FK rejects a mismatched patient');

SELECT pg_temp.expect_error(
    $$INSERT INTO queue_entries (appointment_id, patient_id, doctor_id, queue_date, queue_number)
      VALUES ((SELECT id FROM ids WHERE name = 'appt_h'),
              (SELECT id FROM ids WHERE name = 'patient_1'),
              (SELECT id FROM ids WHERE name = 'doctor_2'),
              '2026-12-15', 7)$$,
    '23503', 'queue_entries composite FK rejects a mismatched doctor');

INSERT INTO queue_entries (patient_id, doctor_id, queue_date, queue_number)
VALUES ((SELECT id FROM ids WHERE name = 'patient_2'),
        (SELECT id FROM ids WHERE name = 'doctor_1'),
        '2026-12-14', 2);

INSERT INTO queue_entries (patient_id, doctor_id, queue_date, queue_number)
VALUES ((SELECT id FROM ids WHERE name = 'patient_2'),
        (SELECT id FROM ids WHERE name = 'doctor_1'),
        '2026-12-14', 3);

DO $$
DECLARE n integer;
BEGIN
    SELECT count(*) INTO n FROM queue_entries
    WHERE appointment_id IS NULL
      AND doctor_id = (SELECT id FROM ids WHERE name = 'doctor_1')
      AND queue_date = '2026-12-14';
    IF n <> 2 THEN
        RAISE EXCEPTION 'multiple walk-in tickets with NULL appointment_id should be allowed, found %', n;
    END IF;
    RAISE NOTICE 'PASS: walk-ins have NULL appointment_id and are not blocked by the unique key';
END $$;

INSERT INTO queue_entries (appointment_id, patient_id, doctor_id, queue_date, queue_number)
VALUES ((SELECT id FROM ids WHERE name = 'appt_b'),
        (SELECT id FROM ids WHERE name = 'patient_2'),
        (SELECT id FROM ids WHERE name = 'doctor_2'),
        '2026-12-14', 1);

SELECT pg_temp.expect_error(
    $$INSERT INTO queue_entries (appointment_id, patient_id, doctor_id, queue_date, queue_number)
      VALUES ((SELECT id FROM ids WHERE name = 'appt_b'),
              (SELECT id FROM ids WHERE name = 'patient_2'),
              (SELECT id FROM ids WHERE name = 'doctor_2'),
              '2026-12-14', 2)$$,
    '23505', 'queue_entries one ticket per appointment (second doctor)');

SELECT pg_temp.expect_error(
    $$UPDATE queue_entries
      SET status = 'called', called_at = checked_in_at - interval '1 minute'
      WHERE id = (SELECT id FROM ids WHERE name = 'queue_g')$$,
    '23514', 'queue_entries.called_at cannot precede checked_in_at');

UPDATE queue_entries
SET status = 'called', called_at = checked_in_at
WHERE id = (SELECT id FROM ids WHERE name = 'queue_g');

SELECT pg_temp.expect_error(
    $$UPDATE queue_entries
      SET status = 'completed', completed_at = checked_in_at - interval '1 minute'
      WHERE id = (SELECT id FROM ids WHERE name = 'queue_g')$$,
    '23514', 'queue_entries.completed_at cannot precede checked_in_at');

UPDATE queue_entries
SET status = 'completed', completed_at = checked_in_at
WHERE id = (SELECT id FROM ids WHERE name = 'queue_g');

-- ---------------------------------------------------------------------------
-- Defaults for scheduling rows
-- ---------------------------------------------------------------------------

INSERT INTO appointments (patient_id, doctor_id, starts_at, ends_at)
VALUES ((SELECT id FROM ids WHERE name = 'patient_1'),
        (SELECT id FROM ids WHERE name = 'doctor_1'),
        '2026-12-17 09:00+00', '2026-12-17 09:30+00');

DO $$
DECLARE a record;
BEGIN
    SELECT * INTO a FROM appointments
    WHERE starts_at = '2026-12-17 09:00+00';
    IF a.status <> 'scheduled' THEN
        RAISE EXCEPTION 'appointments.status default is not scheduled';
    END IF;
    IF a.created_at IS NULL OR a.updated_at IS NULL THEN
        RAISE EXCEPTION 'appointments timestamps have no default';
    END IF;
    RAISE NOTICE 'PASS: appointments.status default';
END $$;

INSERT INTO queue_entries (patient_id, doctor_id, queue_date, queue_number)
VALUES ((SELECT id FROM ids WHERE name = 'patient_2'),
        (SELECT id FROM ids WHERE name = 'doctor_1'),
        '2026-12-17', 1);

DO $$
DECLARE q record;
BEGIN
    SELECT * INTO q FROM queue_entries
    WHERE queue_date = '2026-12-17'
      AND doctor_id = (SELECT id FROM ids WHERE name = 'doctor_1');
    IF q.status <> 'waiting' THEN
        RAISE EXCEPTION 'queue_entries.status default is not waiting';
    END IF;
    IF q.checked_in_at IS NULL THEN
        RAISE EXCEPTION 'queue_entries.checked_in_at has no default';
    END IF;
    RAISE NOTICE 'PASS: queue_entries.status and checked_in_at defaults';
END $$;

-- ---------------------------------------------------------------------------
-- Released statuses free the slot
-- ---------------------------------------------------------------------------

UPDATE appointments SET status = 'no_show'
WHERE id = (SELECT id FROM ids WHERE name = 'appt_g');

INSERT INTO appointments (patient_id, doctor_id, starts_at, ends_at, reason)
VALUES ((SELECT id FROM ids WHERE name = 'patient_1'),
        (SELECT id FROM ids WHERE name = 'doctor_1'),
        '2026-12-14 09:00+00', '2026-12-14 09:30+00', 'I');

INSERT INTO ids SELECT 'appt_i', id FROM appointments WHERE reason = 'I';

UPDATE appointments SET status = 'completed'
WHERE id = (SELECT id FROM ids WHERE name = 'appt_i');

INSERT INTO appointments (patient_id, doctor_id, starts_at, ends_at, reason)
VALUES ((SELECT id FROM ids WHERE name = 'patient_1'),
        (SELECT id FROM ids WHERE name = 'doctor_1'),
        '2026-12-14 09:00+00', '2026-12-14 09:30+00', 'J');

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM appointments WHERE reason = 'J') THEN
        RAISE EXCEPTION 'completed appointment did not free its slot';
    END IF;
    RAISE NOTICE 'PASS: no_show and completed appointments free their slots';
END $$;

-- ---------------------------------------------------------------------------
-- Delete rules
-- ---------------------------------------------------------------------------

SELECT pg_temp.expect_error(
    $$DELETE FROM patients WHERE id = (SELECT id FROM ids WHERE name = 'patient_1')$$,
    '23503', 'patients delete restricted by appointments');

SELECT pg_temp.expect_error(
    $$DELETE FROM roles WHERE code = 't_patient'$$,
    '23503', 'roles delete restricted by users');

SELECT pg_temp.expect_error(
    $$DELETE FROM departments WHERE id = (SELECT id FROM ids WHERE name = 'dept')$$,
    '23503', 'departments delete restricted by staff');

SELECT pg_temp.expect_error(
    $$DELETE FROM doctors WHERE id = (SELECT id FROM ids WHERE name = 'doctor_1')$$,
    '23503', 'doctors delete restricted by schedules and appointments');

SELECT pg_temp.expect_error(
    $$DELETE FROM users WHERE id = (SELECT id FROM ids WHERE name = 'user_p1')$$,
    '23503', 'users delete restricted by patients');

DELETE FROM permissions WHERE code = 'test.write';

DO $$
DECLARE n integer;
BEGIN
    SELECT count(*) INTO n
    FROM role_permissions rp
    JOIN permissions p ON p.id = rp.permission_id
    WHERE p.code = 'test.write';
    IF n <> 0 THEN
        RAISE EXCEPTION 'permission delete did not cascade test.write grants';
    END IF;
    RAISE NOTICE 'PASS: delete rules and permission cascade';
END $$;

-- ---------------------------------------------------------------------------
-- Final fixture sanity and cleanup
-- ---------------------------------------------------------------------------

DO $$
DECLARE
    n integer;
BEGIN
    SELECT count(*) INTO n FROM roles;
    IF n = 0 THEN RAISE EXCEPTION 'roles fixtures missing'; END IF;
    SELECT count(*) INTO n FROM users;
    IF n = 0 THEN RAISE EXCEPTION 'users fixtures missing'; END IF;
    SELECT count(*) INTO n FROM appointments;
    IF n = 0 THEN RAISE EXCEPTION 'appointments fixtures missing'; END IF;
    SELECT count(*) INTO n FROM queue_entries;
    IF n = 0 THEN RAISE EXCEPTION 'queue_entries fixtures missing'; END IF;
END $$;

ROLLBACK;

\echo 'ALL HOS-9 SCHEMA TESTS PASSED'
