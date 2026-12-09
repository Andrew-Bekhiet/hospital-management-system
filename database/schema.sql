-- Hospital Management System — HOS-9 core schema
-- Target: PostgreSQL 15+.
--
-- Creates the 11 core identity, people, and scheduling tables from
-- documentation/database/erd.md. Clinical (HOS-10) tables are intentionally
-- absent. Firebase Authentication owns credentials; no password, reset-token,
-- or session columns exist here.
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

COMMIT;
