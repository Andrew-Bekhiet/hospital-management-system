-- Hospital Management System — HOS-9 core and HOS-10 clinical schema
-- Target: PostgreSQL 15+.
--
-- Creates the 19 tables from documentation/database/erd.md: the 11 core
-- identity, people, and scheduling tables, then the clinical, lab,
-- notification, and audit tables. Firebase Authentication owns credentials;
-- no password, reset-token, or session columns exist here. Medical records are
-- visit metadata plus an object-storage key for the uploaded PDF, not
-- structured clinical fields.
--
-- Run against a fresh database:
--   psql -v ON_ERROR_STOP=1 -d hms -f database/schema.sql
--
-- Reference data (five roles and the 40 permission codes) is seeded
-- separately by database/seed/roles_and_permissions.sql.

BEGIN;

-- The appointment exclusion constraint combines a bigint equality with a
-- range overlap, which requires btree_gist. Installed once per database.
CREATE EXTENSION IF NOT EXISTS btree_gist;

-- ---------------------------------------------------------------------------
-- Identity and access
-- ---------------------------------------------------------------------------

CREATE TABLE roles (
    id          bigint      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code        text        NOT NULL,
    name        text        NOT NULL,
    description text,
    is_system   boolean     NOT NULL DEFAULT false,
    created_at  timestamptz NOT NULL DEFAULT now(),
    updated_at  timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT roles_code_key UNIQUE (code),
    CONSTRAINT roles_code_check CHECK (code ~ '^[a-z][a-z0-9_]*$')
);

CREATE TABLE permissions (
    id          bigint      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code        text        NOT NULL,
    module      text        NOT NULL,
    description text,
    created_at  timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT permissions_code_key UNIQUE (code),
    CONSTRAINT permissions_code_check
        CHECK (code ~ '^[a-z][a-z0-9_]*\.[a-z][a-z0-9_]*$')
);

CREATE INDEX permissions_module_idx ON permissions (module);

CREATE TABLE role_permissions (
    role_id       bigint NOT NULL,
    permission_id bigint NOT NULL,
    CONSTRAINT role_permissions_pkey PRIMARY KEY (role_id, permission_id),
    CONSTRAINT role_permissions_role_id_fkey
        FOREIGN KEY (role_id) REFERENCES roles (id) ON DELETE CASCADE,
    CONSTRAINT role_permissions_permission_id_fkey
        FOREIGN KEY (permission_id) REFERENCES permissions (id) ON DELETE CASCADE
);

CREATE INDEX role_permissions_permission_idx
    ON role_permissions (permission_id);

CREATE TABLE users (
    id           bigint      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    firebase_uid text        NOT NULL,
    email        text        NOT NULL,
    full_name    text        NOT NULL,
    phone        text        NOT NULL,
    gender       text,
    role_id      bigint      NOT NULL,
    is_active    boolean     NOT NULL DEFAULT true,
    created_at   timestamptz NOT NULL DEFAULT now(),
    updated_at   timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT users_firebase_uid_key UNIQUE (firebase_uid),
    CONSTRAINT users_email_key UNIQUE (email),
    CONSTRAINT users_email_lowercase_check CHECK (email = lower(email)),
    CONSTRAINT users_gender_check
        CHECK (gender IN ('female', 'male', 'other', 'unknown')),
    CONSTRAINT users_role_id_fkey
        FOREIGN KEY (role_id) REFERENCES roles (id) ON DELETE RESTRICT
);

-- Role-scoped lists and the doctor/patient gender filters. The leading column
-- also serves role-only lookups.
CREATE INDEX users_role_gender_idx ON users (role_id, gender);
CREATE INDEX users_role_active_idx ON users (role_id) WHERE is_active;

-- ---------------------------------------------------------------------------
-- People
-- ---------------------------------------------------------------------------

CREATE TABLE departments (
    id          bigint      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code        text        NOT NULL,
    name        text        NOT NULL,
    description text,
    phone       text,
    is_active   boolean     NOT NULL DEFAULT true,
    created_at  timestamptz NOT NULL DEFAULT now(),
    updated_at  timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT departments_code_key UNIQUE (code),
    CONSTRAINT departments_name_key UNIQUE (name)
);

CREATE TABLE staff (
    id            bigint      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id       bigint      NOT NULL,
    staff_number  text        NOT NULL,
    department_id bigint,
    job_title     text,
    hired_on      date,
    created_at    timestamptz NOT NULL DEFAULT now(),
    updated_at    timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT staff_user_id_key UNIQUE (user_id),
    CONSTRAINT staff_staff_number_key UNIQUE (staff_number),
    CONSTRAINT staff_user_id_fkey
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE RESTRICT,
    CONSTRAINT staff_department_id_fkey
        FOREIGN KEY (department_id) REFERENCES departments (id) ON DELETE RESTRICT
);

CREATE INDEX staff_department_id_idx ON staff (department_id);

CREATE TABLE doctors (
    id             bigint      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    staff_id       bigint      NOT NULL,
    specialty      text        NOT NULL,
    license_number text,
    created_at     timestamptz NOT NULL DEFAULT now(),
    updated_at     timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT doctors_staff_id_key UNIQUE (staff_id),
    CONSTRAINT doctors_license_number_key UNIQUE (license_number),
    CONSTRAINT doctors_staff_id_fkey
        FOREIGN KEY (staff_id) REFERENCES staff (id) ON DELETE RESTRICT
);

CREATE TABLE patients (
    id                           bigint      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id                      bigint      NOT NULL,
    patient_number               text        NOT NULL,
    date_of_birth                date,
    address                      text,
    emergency_contact_name         text,
    emergency_contact_relationship text,
    emergency_contact_phone        text,
    created_at                   timestamptz NOT NULL DEFAULT now(),
    updated_at                   timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT patients_user_id_key UNIQUE (user_id),
    CONSTRAINT patients_patient_number_key UNIQUE (patient_number),
    CONSTRAINT patients_emergency_contact_check CHECK (
        num_nonnulls(
            emergency_contact_name,
            emergency_contact_relationship,
            emergency_contact_phone
        ) IN (0, 3)
    ),
    CONSTRAINT patients_user_id_fkey
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE RESTRICT
);

-- ---------------------------------------------------------------------------
-- Scheduling
-- ---------------------------------------------------------------------------

CREATE TABLE schedules (
    id           bigint      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    doctor_id    bigint      NOT NULL,
    day_of_week  smallint    NOT NULL,
    start_time   time        NOT NULL,
    end_time     time        NOT NULL,
    slot_minutes smallint    NOT NULL,
    valid_from   date        NOT NULL,
    valid_to     date,
    is_active    boolean     NOT NULL DEFAULT true,
    created_at   timestamptz NOT NULL DEFAULT now(),
    updated_at   timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT schedules_day_of_week_check CHECK (day_of_week BETWEEN 1 AND 7),
    CONSTRAINT schedules_time_order_check CHECK (end_time > start_time),
    CONSTRAINT schedules_slot_minutes_check CHECK (slot_minutes BETWEEN 5 AND 240),
    CONSTRAINT schedules_validity_check
        CHECK (valid_to IS NULL OR valid_to >= valid_from),
    CONSTRAINT schedules_doctor_id_fkey
        FOREIGN KEY (doctor_id) REFERENCES doctors (id) ON DELETE RESTRICT
);

-- Only active windows are unique; a retired window can be replaced by a new
-- row with the same doctor, weekday, and start time.
CREATE UNIQUE INDEX schedules_doctor_day_start_key
    ON schedules (doctor_id, day_of_week, start_time)
    WHERE is_active;

CREATE INDEX schedules_doctor_day_idx
    ON schedules (doctor_id, day_of_week);

CREATE TABLE appointments (
    id         bigint      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    patient_id bigint      NOT NULL,
    doctor_id  bigint      NOT NULL,
    starts_at  timestamptz NOT NULL,
    ends_at    timestamptz NOT NULL,
    status     text        NOT NULL DEFAULT 'scheduled',
    reason     text,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT appointments_time_order_check CHECK (ends_at > starts_at),
    CONSTRAINT appointments_status_check
        CHECK (status IN ('scheduled', 'completed', 'cancelled', 'no_show')),
    -- Redundant as a key by itself; required as the target of the composite
    -- foreign keys from queue_entries (and encounters in HOS-10).
    CONSTRAINT appointments_id_patient_doctor_key
        UNIQUE (id, patient_id, doctor_id),
    CONSTRAINT appointments_patient_id_fkey
        FOREIGN KEY (patient_id) REFERENCES patients (id) ON DELETE RESTRICT,
    CONSTRAINT appointments_doctor_id_fkey
        FOREIGN KEY (doctor_id) REFERENCES doctors (id) ON DELETE RESTRICT
);

CREATE INDEX appointments_doctor_starts_idx
    ON appointments (doctor_id, starts_at);
CREATE INDEX appointments_patient_starts_idx
    ON appointments (patient_id, starts_at);

-- Double-booking guard. Half-open ranges mean 09:00-09:30 and 09:30-10:00
-- are adjacent, not overlapping. The partial predicate keeps cancelled and
-- no-show rows out of the index, so their slots can be booked again.
ALTER TABLE appointments
    ADD CONSTRAINT appointments_no_doctor_overlap
    EXCLUDE USING gist (
        doctor_id WITH =,
        tstzrange(starts_at, ends_at, '[)') WITH &&
    )
    WHERE (status = 'scheduled');

CREATE TABLE queue_entries (
    id             bigint      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    appointment_id bigint,
    patient_id     bigint      NOT NULL,
    doctor_id      bigint      NOT NULL,
    queue_date     date        NOT NULL,
    queue_number   integer     NOT NULL,
    status         text        NOT NULL DEFAULT 'waiting',
    checked_in_at  timestamptz NOT NULL DEFAULT now(),
    called_at      timestamptz,
    completed_at   timestamptz,
    created_at     timestamptz NOT NULL DEFAULT now(),
    updated_at     timestamptz NOT NULL DEFAULT now(),
    -- NULL for walk-ins; PostgreSQL allows multiple NULLs in a unique key.
    CONSTRAINT queue_entries_appointment_id_key UNIQUE (appointment_id),
    CONSTRAINT queue_entries_doctor_date_number_key
        UNIQUE (doctor_id, queue_date, queue_number),
    CONSTRAINT queue_entries_queue_number_check CHECK (queue_number > 0),
    CONSTRAINT queue_entries_status_check
        CHECK (status IN ('waiting', 'called', 'completed', 'skipped', 'cancelled')),
    CONSTRAINT queue_entries_called_at_check
        CHECK (called_at IS NULL OR called_at >= checked_in_at),
    CONSTRAINT queue_entries_completed_at_check
        CHECK (completed_at IS NULL OR completed_at >= checked_in_at),
    CONSTRAINT queue_entries_patient_id_fkey
        FOREIGN KEY (patient_id) REFERENCES patients (id) ON DELETE RESTRICT,
    CONSTRAINT queue_entries_doctor_id_fkey
        FOREIGN KEY (doctor_id) REFERENCES doctors (id) ON DELETE RESTRICT,
    -- MATCH SIMPLE (the default) skips this check when appointment_id is NULL,
    -- which is exactly the walk-in case. When an appointment is present, the
    -- ticket's patient and doctor must match the appointment's.
    CONSTRAINT queue_entries_appointment_fkey
        FOREIGN KEY (appointment_id, patient_id, doctor_id)
        REFERENCES appointments (id, patient_id, doctor_id)
        ON DELETE RESTRICT
);

CREATE INDEX queue_entries_doctor_date_status_idx
    ON queue_entries (doctor_id, queue_date, status);
CREATE INDEX queue_entries_patient_date_idx
    ON queue_entries (patient_id, queue_date);

-- ---------------------------------------------------------------------------
-- Clinical (HOS-10)
-- ---------------------------------------------------------------------------

CREATE TABLE encounters (
    id                  bigint      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    patient_id          bigint      NOT NULL,
    doctor_id           bigint      NOT NULL,
    appointment_id      bigint,
    visit_date          date        NOT NULL,
    record_file_name    text,
    record_content_type text,
    record_storage_key  text,
    record_uploaded_at  timestamptz,
    created_at          timestamptz NOT NULL DEFAULT now(),
    updated_at          timestamptz NOT NULL DEFAULT now(),
    -- NULL for a walk-in encounter; PostgreSQL allows multiple NULLs.
    CONSTRAINT encounters_appointment_id_key UNIQUE (appointment_id),
    CONSTRAINT encounters_record_storage_key_key UNIQUE (record_storage_key),
    -- The PDF fields travel together: either no record or a complete one.
    CONSTRAINT encounters_record_check CHECK (
        num_nonnulls(
            record_file_name,
            record_content_type,
            record_storage_key,
            record_uploaded_at
        ) IN (0, 4)
    ),
    CONSTRAINT encounters_patient_id_fkey
        FOREIGN KEY (patient_id) REFERENCES patients (id) ON DELETE RESTRICT,
    CONSTRAINT encounters_doctor_id_fkey
        FOREIGN KEY (doctor_id) REFERENCES doctors (id) ON DELETE RESTRICT,
    -- Same MATCH SIMPLE pattern as queue_entries: skipped when the encounter
    -- is a walk-in, enforced when it is linked to an appointment.
    CONSTRAINT encounters_appointment_fkey
        FOREIGN KEY (appointment_id, patient_id, doctor_id)
        REFERENCES appointments (id, patient_id, doctor_id)
        ON DELETE RESTRICT
);

CREATE INDEX encounters_patient_visit_idx ON encounters (patient_id, visit_date);
CREATE INDEX encounters_doctor_visit_idx ON encounters (doctor_id, visit_date);

CREATE TABLE prescriptions (
    id            bigint      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    encounter_id  bigint      NOT NULL,
    prescribed_on date        NOT NULL,
    created_at    timestamptz NOT NULL DEFAULT now(),
    updated_at    timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT prescriptions_encounter_id_fkey
        FOREIGN KEY (encounter_id) REFERENCES encounters (id) ON DELETE RESTRICT
);

CREATE INDEX prescriptions_encounter_idx ON prescriptions (encounter_id);

CREATE TABLE prescription_items (
    id              bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    prescription_id bigint NOT NULL,
    medication      text   NOT NULL,
    dosage          text   NOT NULL,
    instructions    text   NOT NULL,
    CONSTRAINT prescription_items_prescription_id_fkey
        FOREIGN KEY (prescription_id) REFERENCES prescriptions (id)
        ON DELETE CASCADE
);

CREATE INDEX prescription_items_prescription_idx
    ON prescription_items (prescription_id);

CREATE TABLE lab_tests (
    id         bigint      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code       text        NOT NULL,
    name       text        NOT NULL,
    is_active  boolean     NOT NULL DEFAULT true,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT lab_tests_code_key UNIQUE (code),
    CONSTRAINT lab_tests_name_key UNIQUE (name)
);

CREATE TABLE lab_orders (
    id           bigint      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    encounter_id bigint      NOT NULL,
    lab_test_id  bigint      NOT NULL,
    ordered_at   timestamptz NOT NULL DEFAULT now(),
    status       text        NOT NULL DEFAULT 'pending',
    created_at   timestamptz NOT NULL DEFAULT now(),
    updated_at   timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT lab_orders_status_check
        CHECK (status IN ('pending', 'in_progress', 'ready_for_review', 'released')),
    CONSTRAINT lab_orders_encounter_id_fkey
        FOREIGN KEY (encounter_id) REFERENCES encounters (id) ON DELETE RESTRICT,
    CONSTRAINT lab_orders_lab_test_id_fkey
        FOREIGN KEY (lab_test_id) REFERENCES lab_tests (id) ON DELETE RESTRICT
);

CREATE INDEX lab_orders_encounter_idx ON lab_orders (encounter_id);
CREATE INDEX lab_orders_status_ordered_idx ON lab_orders (status, ordered_at);

CREATE TABLE lab_results (
    id                    bigint      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    lab_order_id          bigint      NOT NULL,
    uploaded_by_user_id   bigint      NOT NULL,
    uploaded_at           timestamptz NOT NULL DEFAULT now(),
    released_by_doctor_id bigint,
    released_at           timestamptz,
    result_file_name      text        NOT NULL,
    result_content_type   text        NOT NULL,
    result_storage_key    text        NOT NULL,
    created_at            timestamptz NOT NULL DEFAULT now(),
    updated_at            timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT lab_results_lab_order_id_key UNIQUE (lab_order_id),
    CONSTRAINT lab_results_result_storage_key_key UNIQUE (result_storage_key),
    -- A result is released by a doctor at a time, or not released at all.
    CONSTRAINT lab_results_release_check CHECK (
        num_nonnulls(released_by_doctor_id, released_at) IN (0, 2)
    ),
    CONSTRAINT lab_results_released_at_check
        CHECK (released_at IS NULL OR released_at >= uploaded_at),
    CONSTRAINT lab_results_lab_order_id_fkey
        FOREIGN KEY (lab_order_id) REFERENCES lab_orders (id)
        ON DELETE CASCADE,
    CONSTRAINT lab_results_uploaded_by_user_id_fkey
        FOREIGN KEY (uploaded_by_user_id) REFERENCES users (id)
        ON DELETE RESTRICT,
    CONSTRAINT lab_results_released_by_doctor_id_fkey
        FOREIGN KEY (released_by_doctor_id) REFERENCES doctors (id)
        ON DELETE RESTRICT
);

CREATE INDEX lab_results_released_by_idx
    ON lab_results (released_by_doctor_id);
CREATE INDEX lab_results_released_at_idx ON lab_results (released_at);

-- ---------------------------------------------------------------------------
-- Notifications (HOS-10)
-- ---------------------------------------------------------------------------

CREATE TABLE notifications (
    id         bigint      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id    bigint      NOT NULL,
    type       text        NOT NULL,
    title      text        NOT NULL,
    body       text        NOT NULL,
    read_at    timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT notifications_type_check
        CHECK (type IN ('booking', 'lab_result')),
    CONSTRAINT notifications_user_id_fkey
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE INDEX notifications_user_created_idx
    ON notifications (user_id, created_at);
-- Unread badge and inbox queries; read rows leave the index.
CREATE INDEX notifications_user_unread_idx
    ON notifications (user_id)
    WHERE read_at IS NULL;

-- ---------------------------------------------------------------------------
-- Audit log
-- ---------------------------------------------------------------------------

-- Append-only by convention: the backend inserts and never updates or deletes.
-- There is deliberately no updated_at column. entity_id has no foreign key
-- because the target table varies; it is always read together with
-- entity_type.
CREATE TABLE audit_logs (
    id          bigint      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id     bigint      NOT NULL,
    action      text        NOT NULL,
    entity_type text        NOT NULL,
    entity_id   bigint,
    occurred_at timestamptz NOT NULL DEFAULT now(),
    metadata    jsonb       NOT NULL DEFAULT '{}',
    CONSTRAINT audit_logs_metadata_check
        CHECK (jsonb_typeof(metadata) = 'object'),
    CONSTRAINT audit_logs_user_id_fkey
        FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE RESTRICT
);

CREATE INDEX audit_logs_user_occurred_idx ON audit_logs (user_id, occurred_at);
CREATE INDEX audit_logs_entity_idx ON audit_logs (entity_type, entity_id);
CREATE INDEX audit_logs_occurred_idx ON audit_logs (occurred_at);

COMMIT;
