-- Hospital Management System — HOS-10 clinical schema validation
--
-- Runs structural checks and every acceptance test for the clinical, lab,
-- notification, and audit tables. All fixtures are temporary: the script ends
-- with ROLLBACK, so the database is left exactly as it was.
--
-- Requires the schema from database/schema.sql.
--
--   psql -v ON_ERROR_STOP=1 -d hms -f database/tests/clinical_constraints_test.sql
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
    missing text;
    n integer;
BEGIN
    SELECT string_agg(t, ', ') INTO missing
    FROM unnest(ARRAY[
        'encounters', 'prescriptions', 'prescription_items', 'lab_tests',
        'lab_orders', 'lab_results', 'notifications', 'audit_logs'
    ]) AS t
    WHERE to_regclass('public.' || t) IS NULL;
    IF missing IS NOT NULL THEN
        RAISE EXCEPTION 'missing clinical tables: %', missing;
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
          'encounters', 'prescriptions', 'prescription_items', 'lab_tests',
          'lab_orders', 'lab_results', 'notifications', 'audit_logs'
      )
      AND column_name = 'id'
      AND is_identity = 'YES'
      AND identity_generation = 'ALWAYS'
      AND data_type = 'bigint';
    IF n <> 8 THEN
        RAISE EXCEPTION 'expected 8 bigint GENERATED ALWAYS identity ids, found %', n;
    END IF;

    SELECT count(*) INTO n
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name IN (
          'encounters', 'prescriptions', 'prescription_items', 'lab_tests',
          'lab_orders', 'lab_results', 'notifications', 'audit_logs'
      )
      AND (column_name ILIKE '%password%'
           OR column_name ILIKE '%token%'
           OR column_name ILIKE '%session%'
           OR column_name ILIKE '%credential%');
    IF n <> 0 THEN
        RAISE EXCEPTION 'credential-like columns must not exist, found %', n;
    END IF;

    RAISE NOTICE 'PASS: 8 clinical tables, identity keys, no credential columns';
END $$;

DO $$
DECLARE
    missing text;
BEGIN
    SELECT string_agg(expected.tbl || '.' || expected.con || ' delete=' || expected.action, ', ')
           INTO missing
    FROM (VALUES
        ('encounters', 'encounters_patient_id_fkey', 'r'),
        ('encounters', 'encounters_doctor_id_fkey', 'r'),
        ('encounters', 'encounters_appointment_fkey', 'r'),
        ('prescriptions', 'prescriptions_encounter_id_fkey', 'r'),
        ('prescription_items', 'prescription_items_prescription_id_fkey', 'c'),
        ('lab_orders', 'lab_orders_encounter_id_fkey', 'r'),
        ('lab_orders', 'lab_orders_lab_test_id_fkey', 'r'),
        ('lab_results', 'lab_results_lab_order_id_fkey', 'c'),
        ('lab_results', 'lab_results_uploaded_by_user_id_fkey', 'r'),
        ('lab_results', 'lab_results_released_by_doctor_id_fkey', 'r'),
        ('notifications', 'notifications_user_id_fkey', 'c'),
        ('audit_logs', 'audit_logs_user_id_fkey', 'r')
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

    RAISE NOTICE 'PASS: 12 clinical foreign keys with documented delete rules';
END $$;

DO $$
DECLARE
    missing text;
BEGIN
    SELECT string_agg(x, ', ') INTO missing
    FROM unnest(ARRAY[
        'encounters_appointment_id_key', 'encounters_record_storage_key_key',
        'lab_tests_code_key', 'lab_tests_name_key',
        'lab_results_lab_order_id_key', 'lab_results_result_storage_key_key'
    ]) AS x
    WHERE NOT EXISTS (
        SELECT 1
        FROM pg_constraint c
        JOIN pg_class t ON t.oid = c.conrelid
        WHERE t.relname IN (
            'encounters', 'lab_tests', 'lab_results'
        )
          AND c.conname = x
          AND c.contype = 'u'
    );
    IF missing IS NOT NULL THEN
        RAISE EXCEPTION 'missing unique constraints: %', missing;
    END IF;

    SELECT string_agg(x, ', ') INTO missing
    FROM unnest(ARRAY[
        'encounters_record_check', 'lab_orders_status_check',
        'lab_results_release_check', 'lab_results_released_at_check',
        'notifications_type_check', 'audit_logs_metadata_check'
    ]) AS x
    WHERE NOT EXISTS (
        SELECT 1
        FROM pg_constraint c
        JOIN pg_class t ON t.oid = c.conrelid
        WHERE t.relname IN (
            'encounters', 'lab_orders', 'lab_results', 'notifications', 'audit_logs'
        )
          AND c.conname = x
          AND c.contype = 'c'
    );
    IF missing IS NOT NULL THEN
        RAISE EXCEPTION 'missing check constraints: %', missing;
    END IF;

    RAISE NOTICE 'PASS: 6 clinical unique constraints and 6 check constraints';
END $$;

DO $$
DECLARE
    missing text;
    def text;
BEGIN
    SELECT string_agg(i, ', ') INTO missing
    FROM unnest(ARRAY[
        'encounters_patient_visit_idx',
        'encounters_doctor_visit_idx',
        'prescriptions_encounter_idx',
        'prescription_items_prescription_idx',
        'lab_orders_encounter_idx',
        'lab_orders_status_ordered_idx',
        'lab_results_released_by_idx',
        'lab_results_released_at_idx',
        'notifications_user_created_idx',
        'notifications_user_unread_idx',
        'audit_logs_user_occurred_idx',
        'audit_logs_entity_idx',
        'audit_logs_occurred_idx'
    ]) AS i
    WHERE to_regclass('public.' || i) IS NULL;
    IF missing IS NOT NULL THEN
        RAISE EXCEPTION 'missing indexes: %', missing;
    END IF;

    SELECT indexdef INTO def FROM pg_indexes
    WHERE schemaname = 'public' AND indexname = 'notifications_user_unread_idx';
    IF def NOT LIKE '%WHERE (read_at IS NULL)%' THEN
        RAISE EXCEPTION 'notifications_user_unread_idx must be partial: %', def;
    END IF;

    RAISE NOTICE 'PASS: all clinical indexes and the unread partial predicate';
END $$;

-- ---------------------------------------------------------------------------
-- Fixtures (temporary; removed by ROLLBACK)
-- ---------------------------------------------------------------------------

CREATE TEMP TABLE ids (
    name text PRIMARY KEY,
    id   bigint NOT NULL
) ON COMMIT DROP;

INSERT INTO roles (code, name) VALUES
    ('t_patient', 'Test Patient'),
    ('t_doctor',  'Test Doctor'),
    ('t_lab',     'Test Lab');

INSERT INTO ids SELECT 'role_patient', id FROM roles WHERE code = 't_patient';
INSERT INTO ids SELECT 'role_doctor',  id FROM roles WHERE code = 't_doctor';
INSERT INTO ids SELECT 'role_lab',     id FROM roles WHERE code = 't_lab';

INSERT INTO users (firebase_uid, email, full_name, phone, role_id) VALUES
    ('uid-cp1',   'cp1@example.test',   'Clinical Patient One', '+201000000101',
     (SELECT id FROM ids WHERE name = 'role_patient')),
    ('uid-cp2',   'cp2@example.test',   'Clinical Patient Two', '+201000000102',
     (SELECT id FROM ids WHERE name = 'role_patient')),
    ('uid-cd1',   'cd1@example.test',   'Clinical Doctor One',  '+201000000103',
     (SELECT id FROM ids WHERE name = 'role_doctor')),
    ('uid-cd2',   'cd2@example.test',   'Clinical Doctor Two',  '+201000000104',
     (SELECT id FROM ids WHERE name = 'role_doctor')),
    ('uid-tech',  'tech@example.test',  'Lab Technician',       '+201000000105',
     (SELECT id FROM ids WHERE name = 'role_lab')),
    ('uid-notif', 'notif@example.test', 'Notification User',    '+201000000106',
     (SELECT id FROM ids WHERE name = 'role_patient')),
    ('uid-audit', 'audit@example.test', 'Audit User',           '+201000000107',
     (SELECT id FROM ids WHERE name = 'role_patient'));

INSERT INTO ids SELECT 'user_cp1',   id FROM users WHERE firebase_uid = 'uid-cp1';
INSERT INTO ids SELECT 'user_cp2',   id FROM users WHERE firebase_uid = 'uid-cp2';
INSERT INTO ids SELECT 'user_cd1',   id FROM users WHERE firebase_uid = 'uid-cd1';
INSERT INTO ids SELECT 'user_cd2',   id FROM users WHERE firebase_uid = 'uid-cd2';
INSERT INTO ids SELECT 'user_tech',  id FROM users WHERE firebase_uid = 'uid-tech';
INSERT INTO ids SELECT 'user_notif', id FROM users WHERE firebase_uid = 'uid-notif';
INSERT INTO ids SELECT 'user_audit', id FROM users WHERE firebase_uid = 'uid-audit';

INSERT INTO patients (user_id, patient_number) VALUES
    ((SELECT id FROM ids WHERE name = 'user_cp1'), 'CP-001'),
    ((SELECT id FROM ids WHERE name = 'user_cp2'), 'CP-002');

INSERT INTO ids SELECT 'patient_1', id FROM patients WHERE patient_number = 'CP-001';
INSERT INTO ids SELECT 'patient_2', id FROM patients WHERE patient_number = 'CP-002';

INSERT INTO staff (user_id, staff_number) VALUES
    ((SELECT id FROM ids WHERE name = 'user_cd1'), 'CS-001'),
    ((SELECT id FROM ids WHERE name = 'user_cd2'), 'CS-002');

INSERT INTO ids SELECT 'staff_1', id FROM staff WHERE staff_number = 'CS-001';
INSERT INTO ids SELECT 'staff_2', id FROM staff WHERE staff_number = 'CS-002';

INSERT INTO doctors (staff_id, specialty) VALUES
    ((SELECT id FROM ids WHERE name = 'staff_1'), 'Cardiology'),
    ((SELECT id FROM ids WHERE name = 'staff_2'), 'Neurology');

INSERT INTO ids SELECT 'doctor_1', id FROM doctors
WHERE staff_id = (SELECT id FROM ids WHERE name = 'staff_1');
INSERT INTO ids SELECT 'doctor_2', id FROM doctors
WHERE staff_id = (SELECT id FROM ids WHERE name = 'staff_2');

INSERT INTO appointments (patient_id, doctor_id, starts_at, ends_at) VALUES
    ((SELECT id FROM ids WHERE name = 'patient_1'),
     (SELECT id FROM ids WHERE name = 'doctor_1'),
     '2026-12-20 09:00+00', '2026-12-20 09:30+00'),
    ((SELECT id FROM ids WHERE name = 'patient_2'),
     (SELECT id FROM ids WHERE name = 'doctor_1'),
     '2026-12-20 10:00+00', '2026-12-20 10:30+00'),
    ((SELECT id FROM ids WHERE name = 'patient_2'),
     (SELECT id FROM ids WHERE name = 'doctor_2'),
     '2026-12-20 11:00+00', '2026-12-20 11:30+00');

INSERT INTO ids SELECT 'appt_1', id FROM appointments
WHERE starts_at = '2026-12-20 09:00+00';
INSERT INTO ids SELECT 'appt_2', id FROM appointments
WHERE starts_at = '2026-12-20 10:00+00';
INSERT INTO ids SELECT 'appt_3', id FROM appointments
WHERE starts_at = '2026-12-20 11:00+00';

-- ---------------------------------------------------------------------------
-- encounters
-- ---------------------------------------------------------------------------

INSERT INTO encounters
    (patient_id, doctor_id, appointment_id, visit_date,
     record_file_name, record_content_type, record_storage_key, record_uploaded_at)
VALUES
    ((SELECT id FROM ids WHERE name = 'patient_1'),
     (SELECT id FROM ids WHERE name = 'doctor_1'),
     (SELECT id FROM ids WHERE name = 'appt_1'),
     '2026-12-20',
     'visit-2026-12-20.pdf', 'application/pdf',
     'records/2026/12/visit-2026-12-20.pdf', '2026-12-20 09:45+00');

INSERT INTO ids SELECT 'encounter_1', id FROM encounters
WHERE appointment_id = (SELECT id FROM ids WHERE name = 'appt_1');

-- Walk-in encounter: no appointment, no record yet.
INSERT INTO encounters (patient_id, doctor_id, visit_date)
VALUES ((SELECT id FROM ids WHERE name = 'patient_1'),
        (SELECT id FROM ids WHERE name = 'doctor_2'),
        '2026-12-21');

INSERT INTO ids SELECT 'encounter_2', id FROM encounters
WHERE doctor_id = (SELECT id FROM ids WHERE name = 'doctor_2')
  AND appointment_id IS NULL;

DO $$
DECLARE e record;
BEGIN
    SELECT * INTO e FROM encounters
    WHERE id = (SELECT id FROM ids WHERE name = 'encounter_1');
    IF e.record_storage_key IS NULL OR e.record_content_type <> 'application/pdf' THEN
        RAISE EXCEPTION 'encounter PDF reference was not stored';
    END IF;
    IF e.created_at IS NULL OR e.updated_at IS NULL THEN
        RAISE EXCEPTION 'encounter timestamps have no default';
    END IF;
    RAISE NOTICE 'PASS: encounter holds a PDF reference';
END $$;

SELECT pg_temp.expect_error(
    $$UPDATE encounters SET record_file_name = 'partial.pdf'
      WHERE id = (SELECT id FROM ids WHERE name = 'encounter_2')$$,
    '23514', 'encounter record fields are all-or-nothing (one of four)');

SELECT pg_temp.expect_error(
    $$UPDATE encounters
      SET record_file_name = 'visit.pdf',
          record_content_type = 'application/pdf',
          record_storage_key = 'records/partial.pdf'
      WHERE id = (SELECT id FROM ids WHERE name = 'encounter_2')$$,
    '23514', 'encounter record fields are all-or-nothing (three of four)');

UPDATE encounters
SET record_file_name = 'walk-in.pdf',
    record_content_type = 'application/pdf',
    record_storage_key = 'records/walk-in.pdf',
    record_uploaded_at = '2026-12-21 11:00+00'
WHERE id = (SELECT id FROM ids WHERE name = 'encounter_2');

SELECT pg_temp.expect_error(
    $$UPDATE encounters SET record_uploaded_at = NULL
      WHERE id = (SELECT id FROM ids WHERE name = 'encounter_2')$$,
    '23514', 'encounter record cannot be partially cleared');

SELECT pg_temp.expect_error(
    $$INSERT INTO encounters
        (patient_id, doctor_id, visit_date,
         record_file_name, record_content_type, record_storage_key, record_uploaded_at)
      VALUES ((SELECT id FROM ids WHERE name = 'patient_2'),
              (SELECT id FROM ids WHERE name = 'doctor_2'),
              '2026-12-22',
              'duplicate.pdf', 'application/pdf',
              'records/walk-in.pdf', '2026-12-22 09:00+00')$$,
    '23505', 'encounter record storage key is unique');

SELECT pg_temp.expect_error(
    $$INSERT INTO encounters (patient_id, doctor_id, appointment_id, visit_date)
      VALUES ((SELECT id FROM ids WHERE name = 'patient_1'),
              (SELECT id FROM ids WHERE name = 'doctor_1'),
              (SELECT id FROM ids WHERE name = 'appt_1'),
              '2026-12-20')$$,
    '23505', 'one encounter per appointment');

SELECT pg_temp.expect_error(
    $$INSERT INTO encounters (patient_id, doctor_id, appointment_id, visit_date)
      VALUES ((SELECT id FROM ids WHERE name = 'patient_1'),
              (SELECT id FROM ids WHERE name = 'doctor_2'),
              (SELECT id FROM ids WHERE name = 'appt_3'),
              '2026-12-20')$$,
    '23503', 'encounter composite FK rejects a mismatched patient');

SELECT pg_temp.expect_error(
    $$INSERT INTO encounters (patient_id, doctor_id, appointment_id, visit_date)
      VALUES ((SELECT id FROM ids WHERE name = 'patient_2'),
              (SELECT id FROM ids WHERE name = 'doctor_1'),
              (SELECT id FROM ids WHERE name = 'appt_3'),
              '2026-12-20')$$,
    '23503', 'encounter composite FK rejects a mismatched doctor');

INSERT INTO encounters (patient_id, doctor_id, appointment_id, visit_date)
VALUES ((SELECT id FROM ids WHERE name = 'patient_2'),
        (SELECT id FROM ids WHERE name = 'doctor_1'),
        (SELECT id FROM ids WHERE name = 'appt_2'),
        '2026-12-20');

INSERT INTO ids SELECT 'encounter_3', id FROM encounters
WHERE appointment_id = (SELECT id FROM ids WHERE name = 'appt_2');

DO $$
DECLARE n integer;
BEGIN
    SELECT count(*) INTO n FROM encounters WHERE appointment_id IS NULL;
    IF n <> 1 THEN
        RAISE EXCEPTION 'multiple walk-in encounters should be allowed, found %', n;
    END IF;
    RAISE NOTICE 'PASS: encounter accepts matching appointments and walk-ins';
END $$;

SELECT pg_temp.expect_error(
    $$DELETE FROM patients WHERE id = (SELECT id FROM ids WHERE name = 'patient_1')$$,
    '23503', 'encounters restrict patient deletion');

SELECT pg_temp.expect_error(
    $$DELETE FROM appointments WHERE id = (SELECT id FROM ids WHERE name = 'appt_1')$$,
    '23503', 'encounters restrict appointment deletion');

SELECT pg_temp.expect_error(
    $$DELETE FROM doctors WHERE id = (SELECT id FROM ids WHERE name = 'doctor_2')$$,
    '23503', 'encounters restrict doctor deletion');

-- ---------------------------------------------------------------------------
-- prescriptions and prescription_items
-- ---------------------------------------------------------------------------

INSERT INTO prescriptions (encounter_id, prescribed_on)
VALUES ((SELECT id FROM ids WHERE name = 'encounter_1'), '2026-12-20');

INSERT INTO ids SELECT 'prescription_1', id FROM prescriptions
WHERE encounter_id = (SELECT id FROM ids WHERE name = 'encounter_1');

INSERT INTO prescription_items (prescription_id, medication, dosage, instructions) VALUES
    ((SELECT id FROM ids WHERE name = 'prescription_1'),
     'Atorvastatin', '20 mg', 'Once nightly'),
    ((SELECT id FROM ids WHERE name = 'prescription_1'),
     'Aspirin', '81 mg', 'Once daily after food');

INSERT INTO prescriptions (encounter_id, prescribed_on)
VALUES ((SELECT id FROM ids WHERE name = 'encounter_2'), '2026-12-21');

INSERT INTO ids SELECT 'prescription_2', id FROM prescriptions
WHERE encounter_id = (SELECT id FROM ids WHERE name = 'encounter_2');

INSERT INTO prescription_items (prescription_id, medication, dosage, instructions)
VALUES ((SELECT id FROM ids WHERE name = 'prescription_2'),
        'Ibuprofen', '400 mg', 'Three times daily');

SELECT pg_temp.expect_error(
    $$INSERT INTO prescriptions (encounter_id, prescribed_on)
      VALUES (999999, '2026-12-20')$$,
    '23503', 'prescriptions.encounter_id foreign key');

SELECT pg_temp.expect_error(
    $$INSERT INTO prescription_items (prescription_id, medication, dosage, instructions)
      VALUES (999999, 'X', '1', 'Y')$$,
    '23503', 'prescription_items.prescription_id foreign key');

SELECT pg_temp.expect_error(
    $$INSERT INTO prescription_items (prescription_id, medication, dosage)
      VALUES ((SELECT id FROM ids WHERE name = 'prescription_1'), 'X', '1')$$,
    '23502', 'prescription_items.instructions NOT NULL');

DELETE FROM prescriptions WHERE id = (SELECT id FROM ids WHERE name = 'prescription_2');

DO $$
DECLARE n integer;
BEGIN
    SELECT count(*) INTO n FROM prescription_items
    WHERE prescription_id = (SELECT id FROM ids WHERE name = 'prescription_2');
    IF n <> 0 THEN
        RAISE EXCEPTION 'prescription delete did not cascade its items';
    END IF;
    RAISE NOTICE 'PASS: prescription delete cascades items';
END $$;

SELECT pg_temp.expect_error(
    $$DELETE FROM encounters WHERE id = (SELECT id FROM ids WHERE name = 'encounter_1')$$,
    '23503', 'prescriptions restrict encounter deletion');

-- ---------------------------------------------------------------------------
-- lab_tests, lab_orders, lab_results
-- ---------------------------------------------------------------------------

INSERT INTO lab_tests (code, name) VALUES
    ('T-CBC', 'Test Complete Blood Count'),
    ('T-LFT', 'Test Liver Function Test');

INSERT INTO ids SELECT 'lab_cbc', id FROM lab_tests WHERE code = 'T-CBC';
INSERT INTO ids SELECT 'lab_lft', id FROM lab_tests WHERE code = 'T-LFT';

SELECT pg_temp.expect_error(
    $$INSERT INTO lab_tests (code, name) VALUES ('T-CBC', 'Other')$$,
    '23505', 'lab_tests.code unique');

SELECT pg_temp.expect_error(
    $$INSERT INTO lab_tests (code, name) VALUES ('T-OTHER', 'Test Complete Blood Count')$$,
    '23505', 'lab_tests.name unique');

DO $$
DECLARE t record;
BEGIN
    SELECT * INTO t FROM lab_tests WHERE code = 'T-CBC';
    IF t.is_active IS DISTINCT FROM true THEN
        RAISE EXCEPTION 'lab_tests.is_active default is not true';
    END IF;
    RAISE NOTICE 'PASS: lab_tests.is_active default';
END $$;

INSERT INTO lab_orders (encounter_id, lab_test_id)
VALUES ((SELECT id FROM ids WHERE name = 'encounter_1'),
        (SELECT id FROM ids WHERE name = 'lab_cbc'));

INSERT INTO ids SELECT 'order_1', id FROM lab_orders
WHERE encounter_id = (SELECT id FROM ids WHERE name = 'encounter_1')
  AND lab_test_id = (SELECT id FROM ids WHERE name = 'lab_cbc');

INSERT INTO lab_orders (encounter_id, lab_test_id, status, ordered_at)
VALUES ((SELECT id FROM ids WHERE name = 'encounter_1'),
        (SELECT id FROM ids WHERE name = 'lab_lft'),
        'in_progress', '2026-12-20 10:30+00');

INSERT INTO ids SELECT 'order_2', id FROM lab_orders
WHERE lab_test_id = (SELECT id FROM ids WHERE name = 'lab_lft');

DO $$
DECLARE o record;
BEGIN
    SELECT * INTO o FROM lab_orders WHERE id = (SELECT id FROM ids WHERE name = 'order_1');
    IF o.status <> 'pending' THEN
        RAISE EXCEPTION 'lab_orders.status default is not pending';
    END IF;
    IF o.ordered_at IS NULL THEN
        RAISE EXCEPTION 'lab_orders.ordered_at has no default';
    END IF;
    RAISE NOTICE 'PASS: lab_orders defaults';
END $$;

SELECT pg_temp.expect_error(
    $$INSERT INTO lab_orders (encounter_id, lab_test_id, status)
      VALUES ((SELECT id FROM ids WHERE name = 'encounter_1'),
              (SELECT id FROM ids WHERE name = 'lab_cbc'), 'collected')$$,
    '23514', 'lab_orders.status domain');

SELECT pg_temp.expect_error(
    $$INSERT INTO lab_orders (encounter_id, lab_test_id)
      VALUES (999999, (SELECT id FROM ids WHERE name = 'lab_cbc'))$$,
    '23503', 'lab_orders.encounter_id foreign key');

SELECT pg_temp.expect_error(
    $$INSERT INTO lab_orders (encounter_id, lab_test_id)
      VALUES ((SELECT id FROM ids WHERE name = 'encounter_1'), 999999)$$,
    '23503', 'lab_orders.lab_test_id foreign key');

INSERT INTO lab_results
    (lab_order_id, uploaded_by_user_id, uploaded_at,
     result_file_name, result_content_type, result_storage_key)
VALUES
    ((SELECT id FROM ids WHERE name = 'order_1'),
     (SELECT id FROM ids WHERE name = 'user_tech'),
     '2026-12-20 12:00+00',
     'cbc-result.pdf', 'application/pdf', 'results/cbc-result.pdf');

INSERT INTO ids SELECT 'result_1', id FROM lab_results
WHERE lab_order_id = (SELECT id FROM ids WHERE name = 'order_1');

DO $$
DECLARE r record;
BEGIN
    SELECT * INTO r FROM lab_results WHERE id = (SELECT id FROM ids WHERE name = 'result_1');
    IF r.released_at IS NOT NULL OR r.released_by_doctor_id IS NOT NULL THEN
        RAISE EXCEPTION 'a new lab result should start unreleased';
    END IF;
    IF r.uploaded_at <> '2026-12-20 12:00+00' THEN
        RAISE EXCEPTION 'lab_results.uploaded_at was not stored';
    END IF;
    RAISE NOTICE 'PASS: lab result belongs to a lab order and starts unreleased';
END $$;

SELECT pg_temp.expect_error(
    $$INSERT INTO lab_results
        (lab_order_id, uploaded_by_user_id, result_file_name, result_content_type, result_storage_key)
      VALUES ((SELECT id FROM ids WHERE name = 'order_1'),
              (SELECT id FROM ids WHERE name = 'user_tech'),
              'second.pdf', 'application/pdf', 'results/second.pdf')$$,
    '23505', 'one lab result per lab order');

SELECT pg_temp.expect_error(
    $$INSERT INTO lab_results
        (lab_order_id, uploaded_by_user_id, result_file_name, result_content_type, result_storage_key)
      VALUES ((SELECT id FROM ids WHERE name = 'order_2'),
              (SELECT id FROM ids WHERE name = 'user_tech'),
              'duplicate.pdf', 'application/pdf', 'results/cbc-result.pdf')$$,
    '23505', 'lab_results result storage key is unique');

SELECT pg_temp.expect_error(
    $$UPDATE lab_results SET released_by_doctor_id = (SELECT id FROM ids WHERE name = 'doctor_1')
      WHERE id = (SELECT id FROM ids WHERE name = 'result_1')$$,
    '23514', 'lab result release is all-or-nothing (doctor only)');

SELECT pg_temp.expect_error(
    $$UPDATE lab_results SET released_at = '2026-12-20 13:00+00'
      WHERE id = (SELECT id FROM ids WHERE name = 'result_1')$$,
    '23514', 'lab result release is all-or-nothing (time only)');

SELECT pg_temp.expect_error(
    $$UPDATE lab_results
      SET released_by_doctor_id = (SELECT id FROM ids WHERE name = 'doctor_1'),
          released_at = '2026-12-20 11:00+00'
      WHERE id = (SELECT id FROM ids WHERE name = 'result_1')$$,
    '23514', 'lab result cannot be released before upload');

UPDATE lab_results
SET released_by_doctor_id = (SELECT id FROM ids WHERE name = 'doctor_1'),
    released_at = '2026-12-20 13:00+00'
WHERE id = (SELECT id FROM ids WHERE name = 'result_1');

DO $$
DECLARE r record;
BEGIN
    SELECT * INTO r FROM lab_results WHERE id = (SELECT id FROM ids WHERE name = 'result_1');
    IF r.released_at IS NULL OR r.released_by_doctor_id IS NULL THEN
        RAISE EXCEPTION 'lab result release was not stored';
    END IF;
    RAISE NOTICE 'PASS: lab result release pair';
END $$;

SELECT pg_temp.expect_error(
    $$INSERT INTO lab_results
        (lab_order_id, uploaded_by_user_id, result_file_name, result_content_type, result_storage_key)
      VALUES ((SELECT id FROM ids WHERE name = 'order_2'), 999999,
              'orphan.pdf', 'application/pdf', 'results/orphan.pdf')$$,
    '23503', 'lab_results.uploaded_by_user_id foreign key');

SELECT pg_temp.expect_error(
    $$INSERT INTO lab_results
        (lab_order_id, uploaded_by_user_id, uploaded_at,
         released_by_doctor_id, released_at,
         result_file_name, result_content_type, result_storage_key)
      VALUES ((SELECT id FROM ids WHERE name = 'order_2'),
              (SELECT id FROM ids WHERE name = 'user_tech'),
              '2026-12-20 12:00+00', 999999, '2026-12-21 13:00+00',
              'bad-release.pdf', 'application/pdf', 'results/bad-release.pdf')$$,
    '23503', 'lab_results.released_by_doctor_id foreign key');

-- encounter_3 has a lab order but no prescription, so the lab-order FK is the
-- only thing that can block its deletion.
INSERT INTO lab_orders (encounter_id, lab_test_id)
VALUES ((SELECT id FROM ids WHERE name = 'encounter_3'),
        (SELECT id FROM ids WHERE name = 'lab_lft'));

SELECT pg_temp.expect_error(
    $$DELETE FROM encounters WHERE id = (SELECT id FROM ids WHERE name = 'encounter_3')$$,
    '23503', 'lab orders restrict encounter deletion');

-- A disposable order proves the result cascade without disturbing order_1.
INSERT INTO lab_orders (encounter_id, lab_test_id)
VALUES ((SELECT id FROM ids WHERE name = 'encounter_2'),
        (SELECT id FROM ids WHERE name = 'lab_cbc'));

INSERT INTO ids SELECT 'order_cascade', id FROM lab_orders
WHERE encounter_id = (SELECT id FROM ids WHERE name = 'encounter_2');

INSERT INTO lab_results
    (lab_order_id, uploaded_by_user_id, result_file_name, result_content_type, result_storage_key)
VALUES ((SELECT id FROM ids WHERE name = 'order_cascade'),
        (SELECT id FROM ids WHERE name = 'user_tech'),
        'cascade.pdf', 'application/pdf', 'results/cascade.pdf');

DELETE FROM lab_orders WHERE id = (SELECT id FROM ids WHERE name = 'order_cascade');

DO $$
DECLARE n integer;
BEGIN
    SELECT count(*) INTO n FROM lab_results
    WHERE lab_order_id = (SELECT id FROM ids WHERE name = 'order_cascade');
    IF n <> 0 THEN
        RAISE EXCEPTION 'lab order delete did not cascade its result';
    END IF;
    RAISE NOTICE 'PASS: lab order delete cascades its result';
END $$;

SELECT pg_temp.expect_error(
    $$DELETE FROM users WHERE id = (SELECT id FROM ids WHERE name = 'user_tech')$$,
    '23503', 'lab_results restrict uploader deletion');

-- ---------------------------------------------------------------------------
-- notifications
-- ---------------------------------------------------------------------------

INSERT INTO notifications (user_id, type, title, body)
VALUES ((SELECT id FROM ids WHERE name = 'user_notif'),
        'booking', 'Appointment confirmed', 'Your visit is confirmed.');

INSERT INTO ids SELECT 'notification_1', id FROM notifications
WHERE user_id = (SELECT id FROM ids WHERE name = 'user_notif');

DO $$
DECLARE n record;
BEGIN
    SELECT * INTO n FROM notifications
    WHERE id = (SELECT id FROM ids WHERE name = 'notification_1');
    IF n.read_at IS NOT NULL THEN
        RAISE EXCEPTION 'a new notification should be unread';
    END IF;
    IF n.created_at IS NULL OR n.updated_at IS NULL THEN
        RAISE EXCEPTION 'notification timestamps have no default';
    END IF;
    RAISE NOTICE 'PASS: notification starts unread';
END $$;

SELECT pg_temp.expect_error(
    $$INSERT INTO notifications (user_id, type, title, body)
      VALUES ((SELECT id FROM ids WHERE name = 'user_notif'),
              'reminder', 'Reminder', 'Body')$$,
    '23514', 'notifications.type domain');

SELECT pg_temp.expect_error(
    $$INSERT INTO notifications (user_id, type, title, body)
      VALUES (999999, 'booking', 'Title', 'Body')$$,
    '23503', 'notifications.user_id foreign key');

UPDATE notifications SET read_at = '2026-12-20 14:00+00'
WHERE id = (SELECT id FROM ids WHERE name = 'notification_1');

INSERT INTO notifications (user_id, type, title, body)
VALUES ((SELECT id FROM ids WHERE name = 'user_notif'),
        'lab_result', 'Result ready', 'Your result is ready.');

DELETE FROM users WHERE id = (SELECT id FROM ids WHERE name = 'user_notif');

DO $$
DECLARE n integer;
BEGIN
    SELECT count(*) INTO n FROM notifications
    WHERE user_id = (SELECT id FROM ids WHERE name = 'user_notif');
    IF n <> 0 THEN
        RAISE EXCEPTION 'user delete did not cascade notifications';
    END IF;
    RAISE NOTICE 'PASS: user delete cascades notifications';
END $$;

-- ---------------------------------------------------------------------------
-- audit_logs
-- ---------------------------------------------------------------------------

INSERT INTO audit_logs (user_id, action, entity_type, entity_id)
VALUES ((SELECT id FROM ids WHERE name = 'user_audit'),
        'encounter.read', 'encounters', (SELECT id FROM ids WHERE name = 'encounter_1'));

INSERT INTO ids SELECT 'audit_1', id FROM audit_logs
WHERE user_id = (SELECT id FROM ids WHERE name = 'user_audit');

DO $$
DECLARE a record;
BEGIN
    SELECT * INTO a FROM audit_logs WHERE id = (SELECT id FROM ids WHERE name = 'audit_1');
    IF a.metadata IS DISTINCT FROM '{}'::jsonb THEN
        RAISE EXCEPTION 'audit_logs.metadata default is not an empty object';
    END IF;
    IF a.occurred_at IS NULL THEN
        RAISE EXCEPTION 'audit_logs.occurred_at has no default';
    END IF;
    RAISE NOTICE 'PASS: audit log defaults';
END $$;

INSERT INTO audit_logs (user_id, action, entity_type, entity_id, metadata)
VALUES ((SELECT id FROM ids WHERE name = 'user_audit'),
        'lab_result.release', 'lab_results', (SELECT id FROM ids WHERE name = 'result_1'),
        '{"released_by": "doctor_1"}');

INSERT INTO audit_logs (user_id, action, entity_type)
VALUES ((SELECT id FROM ids WHERE name = 'user_audit'),
        'catalog.export', 'lab_tests');

SELECT pg_temp.expect_error(
    $$INSERT INTO audit_logs (user_id, action, entity_type, metadata)
      VALUES ((SELECT id FROM ids WHERE name = 'user_audit'),
              'bad.metadata', 'lab_tests', '[]')$$,
    '23514', 'audit_logs.metadata must be a JSON object');

SELECT pg_temp.expect_error(
    $$INSERT INTO audit_logs (user_id, action, entity_type)
      VALUES (999999, 'orphan', 'lab_tests')$$,
    '23503', 'audit_logs.user_id foreign key');

SELECT pg_temp.expect_error(
    $$DELETE FROM users WHERE id = (SELECT id FROM ids WHERE name = 'user_audit')$$,
    '23503', 'audit_logs restrict user deletion');

DO $$
DECLARE n integer;
BEGIN
    SELECT count(*) INTO n FROM audit_logs
    WHERE entity_id IS NULL AND entity_type = 'lab_tests';
    IF n <> 1 THEN
        RAISE EXCEPTION 'audit_logs.entity_id should be nullable for non-row events';
    END IF;
    RAISE NOTICE 'PASS: audit log allows non-row events';
END $$;

-- ---------------------------------------------------------------------------
-- Final fixture sanity and cleanup
-- ---------------------------------------------------------------------------

DO $$
DECLARE
    n integer;
BEGIN
    SELECT count(*) INTO n FROM encounters;
    IF n = 0 THEN RAISE EXCEPTION 'encounter fixtures missing'; END IF;
    SELECT count(*) INTO n FROM prescriptions;
    IF n = 0 THEN RAISE EXCEPTION 'prescription fixtures missing'; END IF;
    SELECT count(*) INTO n FROM lab_orders;
    IF n = 0 THEN RAISE EXCEPTION 'lab order fixtures missing'; END IF;
    SELECT count(*) INTO n FROM lab_results;
    IF n = 0 THEN RAISE EXCEPTION 'lab result fixtures missing'; END IF;
    SELECT count(*) INTO n FROM audit_logs;
    IF n = 0 THEN RAISE EXCEPTION 'audit fixtures missing'; END IF;
END $$;

ROLLBACK;

\echo 'ALL HOS-10 CLINICAL SCHEMA TESTS PASSED'
