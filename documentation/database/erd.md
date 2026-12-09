# Hospital Management System — Entity Relationship Design

**Status:** Approved and implemented in `database/schema.sql` (HOS-9 core, HOS-10 clinical).
**Task:** HOS-9 — ERD and core schema.
**Source of truth for review:** `erd.dbml` (open it in <https://dbdiagram.io> for the complete canvas). This document explains and justifies that design.
**Backend:** Node.js (confirmed by the project lead on 8 Dec 2026). The schema itself is framework-independent.
**Demo:** 14 Dec 2026. Patient data is fictional.

---

## 1. Scope

The ERD models the whole system, but implementation is split across two Linear issues:

| Scope | Tables | Issue |
| --- | --- | --- |
| Core identity, people, scheduling | `users`, `roles`, `permissions`, `role_permissions`, `patients`, `staff`, `doctors`, `departments`, `schedules`, `appointments`, `queue_entries` | HOS-9 |
| Clinical, lab, notifications, audit | `encounters`, `prescriptions`, `prescription_items`, `lab_tests`, `lab_orders`, `lab_results`, `notifications`, `audit_logs` | HOS-10 |

`role_permissions` is included because the brief requires a permission model; it is the junction that makes `roles` and `permissions` useful.

The full diagram contains 19 tables, all implemented in `database/schema.sql`.

Out of scope for now: pharmacy, billing, nurse vitals, and Lily AI conversation history. Section 10 explains the extension points.

---

## 2. How to review

1. Open `erd.dbml` in dbdiagram.io and check the complete canvas.
2. Read this document alongside it: entities are defined in section 4, relationships in section 5.
3. Check the role matrix in section 6 against the intended product behaviour.
4. Check the appointment constraint in section 7, because it is the hardest acceptance criterion.
5. Check the decisions in section 9 against the implemented schema; D20 records the audit-log amendment.
6. Confirm section 11 against the acceptance criteria.

The approved design is implemented in `database/schema.sql`; `database/README.md` covers running and validating it.

---

## 3. Conventions

| Rule | Choice |
| --- | --- |
| Table names | plural `snake_case` (`appointments`, `lab_orders`, `queue_entries`) |
| Column names | singular `snake_case` (`doctor_id`, `starts_at`, `is_active`) |
| Primary keys | `id bigint generated always as identity` |
| Foreign keys | `<referenced_entity>_id` (`patient_id`, `doctor_id`, `staff_id`) |
| Unique keys | `<table>_<columns>_key` |
| Indexes | `<table>_<columns>_idx` |
| Timestamps | `timestamptz`, stored in UTC; suffix `_at`. `updated_at` is set explicitly by the backend on every update; v1 uses no trigger |
| Dates | `date`; `_on` for the date an action happened (`hired_on`, `prescribed_on`), `_date` for a labeled service day (`visit_date`, `queue_date`); domain terms keep their names (`date_of_birth`, `valid_from`, `valid_to`) |
| Times of day | `time`; suffix `_time` |
| Booleans | `is_` prefix (`is_active`, `is_system`) |
| Status values | lowercase `snake_case` text with a `CHECK` constraint, not a native enum |
| Hospital timezone | `Africa/Cairo` for schedule interpretation, display, `queue_date`, and `visit_date` |
| Deletion | restrict by default; deactivate (`is_active`) instead of deleting business records. `CASCADE` only for rows owned by their parent (prescription items, lab results, notifications, role grants) |

DBML uses `increment` as its notation for an auto-generated key; the DDL will use `bigint generated always as identity`.

**Why text + `CHECK` instead of PostgreSQL enums:** enums cannot have values removed, and every new status needs a migration that touches the type. A `text` column with a named `CHECK` is portable, easy to extend, and still rejects invalid values. Node.js drivers also return enums as strings, so there is no type-mapping benefit.

**Why plural tables:** the brief's list mixes plurals with `queue`. `queue_entries` was chosen for consistency; it is a pure rename if the team prefers the literal `queue`.

---

## 4. Entity catalogue

### 4.1 Identity and access

#### `roles`

The HOS-9 seed will contain exactly five rows: `patient`, `doctor`, `receptionist`, `administrator`, `lab_technician`.

| Column | Type | Null | Default | Notes |
| --- | --- | --- | --- | --- |
| `id` | bigint identity | no | — | PK |
| `code` | text | no | — | Unique; API value used by clients (`user.role`) |
| `name` | text | no | — | Display name |
| `description` | text | yes | — | Admin-facing description |
| `is_system` | boolean | no | `false` | `true` for the five seeded roles; prevents deleting them |
| `created_at` | timestamptz | no | `now()` | |
| `updated_at` | timestamptz | no | `now()` | |

Constraints and indexes: `UNIQUE (code)`, `CHECK (code ~ '^[a-z][a-z0-9_]*$')`.

#### `permissions`

| Column | Type | Null | Default | Notes |
| --- | --- | --- | --- | --- |
| `id` | bigint identity | no | — | PK |
| `code` | text | no | — | Unique; `module.action`, e.g. `appointments.read_all` |
| `module` | text | no | — | Grouping label for the admin UI |
| `description` | text | yes | — | |
| `created_at` | timestamptz | no | `now()` | |

Constraints and indexes: `UNIQUE (code)`, `CHECK (code ~ '^[a-z][a-z0-9_]*\.[a-z][a-z0-9_]*$')`; index on `module`.

#### `role_permissions`

| Column | Type | Null | Notes |
| --- | --- | --- | --- |
| `role_id` | bigint | no | FK → `roles.id`, `ON DELETE CASCADE` |
| `permission_id` | bigint | no | FK → `permissions.id`, `ON DELETE CASCADE` |

Constraints and indexes: composite PK `(role_id, permission_id)`; index on `permission_id` for reverse lookups.

#### `users`

One row per human who can authenticate. Credentials are **not** stored here.

| Column | Type | Null | Default | Notes |
| --- | --- | --- | --- | --- |
| `id` | bigint identity | no | — | PK |
| `firebase_uid` | text | no | — | Unique; Firebase `uid` / `sub` claim |
| `email` | text | no | — | Unique; mirrored from Firebase, stored lowercase |
| `full_name` | text | no | — | API field `name` |
| `phone` | text | no | — | |
| `gender` | text | yes | — | `female`, `male`, `other`, `unknown`; person-level, used by doctor and patient filters |
| `role_id` | bigint | no | — | FK → `roles.id` |
| `is_active` | boolean | no | `true` | Deactivated users cannot use the API |
| `created_at` | timestamptz | no | `now()` | |
| `updated_at` | timestamptz | no | `now()` | |

Constraints and indexes: `UNIQUE (firebase_uid)`, `UNIQUE (email)`, `CHECK (email = lower(email))`, `CHECK (gender IN (...))`, composite index `(role_id, gender)` for role-scoped lists, partial index `(role_id) WHERE is_active`. Email is required because this project uses email/password Firebase accounts; phone-only identities are not supported.

**Gender filter semantics:** the column is nullable, so a value filter such as `gender=female` matches only explicit rows; `NULL` appears as "not specified" and is not returned by a value filter. The backend validates the value against the same four-value domain. Doctor listings filter `users.gender` through `staff`/`doctors`; patient listings filter `users.gender` through `patients`. Filters are not separate permissions: doctor lists require `doctors.read`; patient lists require `patients.read` (or `patients.read_own` for the patient's own record). HOS-26 should add `gender` as an optional exact-match query parameter on both list endpoints.

**Deliberately absent:** `password_hash`, `password_reset_token`, `email_verified`, `refresh_token`. Firebase owns all of them.

---

### 4.2 People

#### `departments`

| Column | Type | Null | Default | Notes |
| --- | --- | --- | --- | --- |
| `id` | bigint identity | no | — | PK |
| `code` | text | no | — | Unique short code, e.g. `CARD` |
| `name` | text | no | — | Unique |
| `description` | text | yes | — | |
| `phone` | text | yes | — | Extension or desk number |
| `is_active` | boolean | no | `true` | |
| `created_at` | timestamptz | no | `now()` | |
| `updated_at` | timestamptz | no | `now()` | |

Constraints and indexes: `UNIQUE (code)`, `UNIQUE (name)`.

#### `staff`

Employment profile for every non-patient role.

| Column | Type | Null | Default | Notes |
| --- | --- | --- | --- | --- |
| `id` | bigint identity | no | — | PK |
| `user_id` | bigint | no | — | FK → `users.id`; unique |
| `staff_number` | text | no | — | Unique HR number |
| `department_id` | bigint | yes | — | FK → `departments.id` |
| `job_title` | text | yes | — | HR title, not the authorization role |
| `hired_on` | date | yes | — | |
| `created_at` | timestamptz | no | `now()` | |
| `updated_at` | timestamptz | no | `now()` | |

Constraints and indexes: `UNIQUE (user_id)`, `UNIQUE (staff_number)`, index on `department_id`.

#### `doctors`

| Column | Type | Null | Default | Notes |
| --- | --- | --- | --- | --- |
| `id` | bigint identity | no | — | PK |
| `staff_id` | bigint | no | — | FK → `staff.id`; unique |
| `specialty` | text | no | — | e.g. Cardiology |
| `license_number` | text | yes | — | Unique when present |
| `created_at` | timestamptz | no | `now()` | |
| `updated_at` | timestamptz | no | `now()` | |

Constraints and indexes: `UNIQUE (staff_id)`, `UNIQUE (license_number)`.

#### `patients`

| Column | Type | Null | Default | Notes |
| --- | --- | --- | --- | --- |
| `id` | bigint identity | no | — | PK |
| `user_id` | bigint | no | — | FK → `users.id`; unique |
| `patient_number` | text | no | — | Unique medical record number |
| `date_of_birth` | date | yes | — | Not yet collected by the current UI |
| `address` | text | yes | — | |
| `emergency_contact_name` | text | yes | — | |
| `emergency_contact_relationship` | text | yes | — | |
| `emergency_contact_phone` | text | yes | — | |
| `created_at` | timestamptz | no | `now()` | |
| `updated_at` | timestamptz | no | `now()` | |

Constraints and indexes: `UNIQUE (user_id)`, `UNIQUE (patient_number)`, `CHECK` that the three emergency-contact fields are all null or all non-null. `date_of_birth` is validated in the backend (it must not be in the future); no `CHECK` uses `current_date`, because PostgreSQL assumes `CHECK` conditions are immutable and stable functions break that assumption. Gender is on `users`, not here.

**Why name/email/phone are not repeated here:** they belong to the person, not the patient role. `GET /patients/me` joins `patients` to `users`. Duplicating them would create two sources of truth and a sync bug.

**Which id does the API expose?** The client-facing `patient.id` is `patients.id`; `users.id` is the account identifier used for administration. A doctor object exposes `doctors.id`; `staff.id` stays an employment detail. Endpoints under `/patients/me` resolve the Firebase `uid` to `users.id`, then to `patients.id`. Keeping this mapping explicit prevents a client from using a user id where an appointment expects a patient id.

---

### 4.3 Scheduling

#### `schedules`

Recurring weekly availability for a doctor.

| Column | Type | Null | Default | Notes |
| --- | --- | --- | --- | --- |
| `id` | bigint identity | no | — | PK |
| `doctor_id` | bigint | no | — | FK → `doctors.id` |
| `day_of_week` | smallint | no | — | ISO-8601: 1 = Monday … 7 = Sunday |
| `start_time` | time | no | — | Hospital-local time |
| `end_time` | time | no | — | Hospital-local time |
| `slot_minutes` | smallint | no | — | Appointment length, 5–240 |
| `valid_from` | date | no | — | First date the window applies |
| `valid_to` | date | yes | — | NULL means open-ended |
| `is_active` | boolean | no | `true` | |
| `created_at` | timestamptz | no | `now()` | |
| `updated_at` | timestamptz | no | `now()` | |

Constraints and indexes: `CHECK (day_of_week BETWEEN 1 AND 7)`, `CHECK (end_time > start_time)`, `CHECK (slot_minutes BETWEEN 5 AND 240)`, `CHECK (valid_to IS NULL OR valid_to >= valid_from)`, partial unique index `(doctor_id, day_of_week, start_time) WHERE is_active`, index `(doctor_id, day_of_week)`.

#### `appointments`

| Column | Type | Null | Default | Notes |
| --- | --- | --- | --- | --- |
| `id` | bigint identity | no | — | PK |
| `patient_id` | bigint | no | — | FK → `patients.id` |
| `doctor_id` | bigint | no | — | FK → `doctors.id` |
| `starts_at` | timestamptz | no | — | UTC |
| `ends_at` | timestamptz | no | — | UTC |
| `status` | text | no | `scheduled` | `scheduled`, `completed`, `cancelled`, `no_show` |
| `reason` | text | yes | — | Patient-supplied reason |
| `created_at` | timestamptz | no | `now()` | |
| `updated_at` | timestamptz | no | `now()` | |

Constraints and indexes: `CHECK (ends_at > starts_at)`, `CHECK (status IN (...))`, `UNIQUE (id, patient_id, doctor_id)` (FK target for queue and encounters), index `(doctor_id, starts_at)`, index `(patient_id, starts_at)`, plus the exclusion constraint in section 7.

#### `queue_entries`

| Column | Type | Null | Default | Notes |
| --- | --- | --- | --- | --- |
| `id` | bigint identity | no | — | PK |
| `appointment_id` | bigint | yes | — | Composite FK → `appointments (id, patient_id, doctor_id)`; unique; NULL for walk-ins |
| `patient_id` | bigint | no | — | FK → `patients.id` |
| `doctor_id` | bigint | no | — | FK → `doctors.id` |
| `queue_date` | date | no | — | Hospital-local service date |
| `queue_number` | integer | no | — | Per doctor per day |
| `status` | text | no | `waiting` | `waiting`, `called`, `completed`, `skipped`, `cancelled` |
| `checked_in_at` | timestamptz | no | `now()` | |
| `called_at` | timestamptz | yes | — | |
| `completed_at` | timestamptz | yes | — | |
| `created_at` | timestamptz | no | `now()` | |
| `updated_at` | timestamptz | no | `now()` | |

Constraints and indexes: `UNIQUE (doctor_id, queue_date, queue_number)`, `UNIQUE (appointment_id)`, `CHECK (queue_number > 0)`, `CHECK (status IN (...))`, `CHECK` timestamp ordering, index `(doctor_id, queue_date, status)`, index `(patient_id, queue_date)`.

**Why `queue_entries` and not `queue`:** every other table is plural; a row is one ticket in a queue. See decision D2 in section 9.

**Queue number assignment:** the backend assigns `queue_number` inside the check-in transaction. The unique key `(doctor_id, queue_date, queue_number)` is the concurrency guard: on a unique violation, retry with the next number or take a per-doctor/day advisory lock. The database does not generate the number itself because the numbering scope is a business rule.

**One ticket per appointment:** `UNIQUE (appointment_id)` means a skipped ticket is returned to `waiting` rather than duplicated. If the hospital wants a new number for every re-check-in, replace it with a partial unique index on `appointment_id` where `status IN ('waiting','called')` and allow historical rows.

**Walk-ins:** a walk-in still needs a `patients` row. Reception registers the patient first, then creates a `queue_entries` row with `appointment_id = NULL`.

**Allowed queue transitions:** `waiting → called → completed`; `waiting` or `called → skipped`; `waiting → cancelled`; and `skipped → waiting` when the patient returns to the same ticket. `completed` and `cancelled` are terminal.

---

### 4.4 Clinical (HOS-10, designed now)

#### `encounters`

| Column | Type | Null | Default | Notes |
| --- | --- | --- | --- | --- |
| `id` | bigint identity | no | — | PK |
| `patient_id` | bigint | no | — | FK → `patients.id` |
| `doctor_id` | bigint | no | — | FK → `doctors.id` |
| `appointment_id` | bigint | yes | — | Composite FK → `appointments (id, patient_id, doctor_id)`; unique |
| `visit_date` | date | no | — | Hospital-local date |
| `record_file_name` | text | yes | — | Display name of the PDF |
| `record_content_type` | text | yes | — | e.g. `application/pdf` |
| `record_storage_key` | text | yes | — | Unique object-storage key |
| `record_uploaded_at` | timestamptz | yes | — | |
| `created_at` | timestamptz | no | `now()` | |
| `updated_at` | timestamptz | no | `now()` | |

Constraints and indexes: `UNIQUE (appointment_id)`, `UNIQUE (record_storage_key)`, `CHECK` that the four `record_*` fields are all null or all non-null, index `(patient_id, visit_date)`, index `(doctor_id, visit_date)`.

#### `prescriptions`

| Column | Type | Null | Default | Notes |
| --- | --- | --- | --- | --- |
| `id` | bigint identity | no | — | PK |
| `encounter_id` | bigint | no | — | FK → `encounters.id` |
| `prescribed_on` | date | no | — | |
| `created_at` | timestamptz | no | `now()` | |
| `updated_at` | timestamptz | no | `now()` | |

Constraints and indexes: index on `encounter_id`.

#### `prescription_items`

| Column | Type | Null | Notes |
| --- | --- | --- | --- |
| `id` | bigint identity | no | PK |
| `prescription_id` | bigint | no | FK → `prescriptions.id`, `ON DELETE CASCADE` |
| `medication` | text | no | |
| `dosage` | text | no | |
| `instructions` | text | no | |

Constraints and indexes: index on `prescription_id`.

#### `lab_tests`

| Column | Type | Null | Default | Notes |
| --- | --- | --- | --- | --- |
| `id` | bigint identity | no | — | PK |
| `code` | text | no | — | Unique |
| `name` | text | no | — | Unique |
| `is_active` | boolean | no | `true` | |
| `created_at` | timestamptz | no | `now()` | |
| `updated_at` | timestamptz | no | `now()` | |

A catalog avoids repeating test names in every order and lets the lab deactivate a test without deleting history. If the team prefers free text, `lab_orders.lab_test_id` can be replaced by `test_name`; see D18.

#### `lab_orders`

| Column | Type | Null | Default | Notes |
| --- | --- | --- | --- | --- |
| `id` | bigint identity | no | — | PK |
| `encounter_id` | bigint | no | — | FK → `encounters.id` |
| `lab_test_id` | bigint | no | — | FK → `lab_tests.id` |
| `ordered_at` | timestamptz | no | `now()` | |
| `status` | text | no | `pending` | `pending`, `in_progress`, `ready_for_review`, `released` |
| `created_at` | timestamptz | no | `now()` | |
| `updated_at` | timestamptz | no | `now()` | |

Constraints and indexes: `CHECK (status IN (...))`, index on `encounter_id`, index `(status, ordered_at)`.

#### `lab_results`

| Column | Type | Null | Default | Notes |
| --- | --- | --- | --- | --- |
| `id` | bigint identity | no | — | PK |
| `lab_order_id` | bigint | no | — | FK → `lab_orders.id`; unique |
| `uploaded_by_user_id` | bigint | no | — | FK → `users.id` (lab technician) |
| `uploaded_at` | timestamptz | no | `now()` | |
| `released_by_doctor_id` | bigint | yes | — | FK → `doctors.id` |
| `released_at` | timestamptz | yes | — | |
| `result_file_name` | text | no | — | |
| `result_content_type` | text | no | — | |
| `result_storage_key` | text | no | — | Unique |
| `created_at` | timestamptz | no | `now()` | |
| `updated_at` | timestamptz | no | `now()` | |

Constraints and indexes: `UNIQUE (lab_order_id)`, `CHECK` that `released_at` and `released_by_doctor_id` are both null or both set, `CHECK (released_at IS NULL OR released_at >= uploaded_at)`, indexes on `released_by_doctor_id` and `released_at`. The PDF exists as soon as the lab technician uploads the result, so the `result_*` fields are `NOT NULL`.

**API mapping for the current Flutter models:** the app expects `test_name`, `ordered_on`, and `result.released_on` as dates. The database stores `lab_test_id`, `ordered_at`, and `released_at`; the API resolves the catalog name to `test_name` and exposes the `Africa/Cairo` date part as `ordered_on` / `released_on`. This keeps ordering precise for the lab queue while preserving the existing client contract.

---

### 4.5 Notifications (HOS-10)

#### `notifications`

| Column | Type | Null | Default | Notes |
| --- | --- | --- | --- | --- |
| `id` | bigint identity | no | — | PK |
| `user_id` | bigint | no | — | FK → `users.id`; recipient |
| `type` | text | no | — | `booking`, `lab_result` |
| `title` | text | no | — | |
| `body` | text | no | — | |
| `read_at` | timestamptz | yes | — | NULL means unread |
| `created_at` | timestamptz | no | `now()` | |
| `updated_at` | timestamptz | no | `now()` | |

Constraints and indexes: `CHECK (type IN (...))`, index `(user_id, created_at)`, partial index `(user_id) WHERE read_at IS NULL`.

**Why `read_at` instead of `is_read`:** the timestamp is strictly more information and removes the possibility of `is_read = true` with no read time. The API maps `is_read = read_at IS NOT NULL`.

No polymorphic foreign key to an appointment or lab order is stored. The current client needs only `type`, `title`, and `body`; deep links can add nullable, typed columns later rather than a generic `entity_type`/`entity_id` pair that cannot be enforced by a foreign key.

---

### 4.6 Audit (HOS-10)

#### `audit_logs`

| Column | Type | Null | Default | Notes |
| --- | --- | --- | --- | --- |
| `id` | bigint identity | no | — | PK |
| `user_id` | bigint | no | — | FK → `users.id`; the actor |
| `action` | text | no | — | e.g. `encounter.read`, `lab_result.release` |
| `entity_type` | text | no | — | Table or resource name |
| `entity_id` | bigint | yes | — | Target row; no FK because the table varies |
| `occurred_at` | timestamptz | no | `now()` | |
| `metadata` | jsonb | no | `'{}'` | Must be a JSON object |

Constraints and indexes: `CHECK (jsonb_typeof(metadata) = 'object')`, index `(user_id, occurred_at)`, index `(entity_type, entity_id)`, index `(occurred_at)`.

`audit_logs` is **append-only by application convention**: the backend inserts rows and never updates or deletes them. No database trigger or privilege enforces immutability, and there is no `updated_at` column. Retention, partitioning, and archival are future operational concerns.

---

## 5. Relationships and cardinalities

Legend: `1:1`, `1:N`, `N:M`. Participation: mandatory means the FK is `NOT NULL`; optional means it is nullable.

| # | Parent | Child | Cardinality | Participation | FK / delete rule |
| --- | --- | --- | --- | --- | --- |
| R1 | `roles` | `users` | 1:N | user mandatory | `users.role_id` → `roles.id`, RESTRICT |
| R2 | `roles` | `role_permissions` | 1:N | mandatory | `role_permissions.role_id`, CASCADE |
| R3 | `permissions` | `role_permissions` | 1:N | mandatory | `role_permissions.permission_id`, CASCADE |
| R4 | `users` | `patients` | 1:1 | patient mandatory | `patients.user_id`, RESTRICT |
| R5 | `users` | `staff` | 1:1 | staff mandatory | `staff.user_id`, RESTRICT |
| R6 | `departments` | `staff` | 1:N | staff department optional | `staff.department_id`, RESTRICT |
| R7 | `staff` | `doctors` | 1:1 | doctor mandatory | `doctors.staff_id`, RESTRICT |
| R8 | `doctors` | `schedules` | 1:N | schedule mandatory | `schedules.doctor_id`, RESTRICT |
| R9 | `patients` | `appointments` | 1:N | appointment mandatory | `appointments.patient_id`, RESTRICT |
| R10 | `doctors` | `appointments` | 1:N | appointment mandatory | `appointments.doctor_id`, RESTRICT |
| R11 | `appointments` | `queue_entries` | 1:0..1 | queue optional | `queue_entries.appointment_id`, RESTRICT |
| R12 | `patients` | `queue_entries` | 1:N | ticket mandatory | `queue_entries.patient_id`, RESTRICT |
| R13 | `doctors` | `queue_entries` | 1:N | ticket mandatory | `queue_entries.doctor_id`, RESTRICT |
| R14 | `patients` | `encounters` | 1:N | encounter mandatory | `encounters.patient_id`, RESTRICT |
| R15 | `doctors` | `encounters` | 1:N | encounter mandatory | `encounters.doctor_id`, RESTRICT |
| R16 | `appointments` | `encounters` | 1:0..1 | encounter appointment optional | `encounters.appointment_id`, RESTRICT |
| R17 | `encounters` | `prescriptions` | 1:N | prescription mandatory | `prescriptions.encounter_id`, RESTRICT |
| R18 | `prescriptions` | `prescription_items` | 1:N | item mandatory | `prescription_items.prescription_id`, CASCADE |
| R19 | `encounters` | `lab_orders` | 1:N | order mandatory | `lab_orders.encounter_id`, RESTRICT |
| R20 | `lab_tests` | `lab_orders` | 1:N | order mandatory | `lab_orders.lab_test_id`, RESTRICT |
| R21 | `lab_orders` | `lab_results` | 1:0..1 | result optional | `lab_results.lab_order_id`, CASCADE |
| R22 | `users` | `lab_results` | 1:N | uploader mandatory | `lab_results.uploaded_by_user_id`, RESTRICT |
| R23 | `doctors` | `lab_results` | 1:N | releaser optional | `lab_results.released_by_doctor_id`, RESTRICT |
| R24 | `users` | `notifications` | 1:N | recipient mandatory | `notifications.user_id`, CASCADE |
| R25 | `users` | `audit_logs` | 1:N | actor mandatory | `audit_logs.user_id`, RESTRICT |

The DDL must declare these actions explicitly. PostgreSQL defaults to `NO ACTION` when no rule is written, which behaves like the restrictive rules above until a constraint is deferred. `RESTRICT` is used for reference data and history; `CASCADE` only for rows that belong to their parent.

Notes on the less obvious relationships:

- **R4/R5 — one profile per role.** A user has exactly one role. A `patient` role should have a `patients` row; a staff role should have a `staff` row. The database cannot enforce that cross-table rule with a simple constraint; the backend creates the profile in the same transaction as the user. A user technically could have both rows; the authorization layer must reject it. This is decision D11.
- **R6/R7 — doctor department is indirect.** A doctor reaches a department through `staff.department_id`. This keeps one department field for every employee type instead of duplicating it on `doctors`. It also means a doctor has one department. Multi-department is a future junction table.
- **R11 — walk-ins have no appointment.** `queue_entries.appointment_id` is nullable. A composite FK `(appointment_id, patient_id, doctor_id)` → `appointments(id, patient_id, doctor_id)` keeps the ticket consistent when an appointment is present. The composite FK is not enforced when `appointment_id` is NULL (SQL `MATCH SIMPLE`).
- **R16 — encounter may be a walk-in.** An encounter linked to an appointment must match its patient and doctor; the same composite-FK pattern applies.
- **R17/R19 — clinical rows derive patient and doctor from the encounter.** Prescriptions and lab orders do not repeat `patient_id` or `doctor_id`. This is deliberate normalization: one visit, one set of clinical facts. The API joins through `encounters` when it needs the patient or doctor.
- **R21 — result is optional until uploaded.** A lab order exists as `pending` before any result row. The API exposes the nested result only when `lab_results.released_at` is set.
- **R25 — audit rows outlive their actor.** `audit_logs.user_id` is `RESTRICT`, so a user with audit history cannot be deleted. `entity_id` has no foreign key because the target table varies; it is always read together with `entity_type`.

---

## 6. Roles, permissions, and Firebase

### 6.1 Firebase boundary

Firebase Authentication owns:

- sign-up, sign-in, sign-out;
- password storage, password reset, email verification;
- ID token issuance, refresh, and revocation.

PostgreSQL owns:

- the application profile linked by `firebase_uid`;
- the authorization role (`users.role_id`);
- role → permission grants;
- all hospital data.

PostgreSQL stores **no password and no token**. There is no `sessions` or `refresh_tokens` table: the backend verifies the Firebase ID token on every request with the Admin SDK and does not mint its own session token.

Proposed request flow:

1. The Flutter app or staff website signs the user in with the Firebase SDK.
2. The client sends `Authorization: Bearer <firebase-id-token>` to the API.
3. The backend verifies the token (`verifyIdToken`), rejects invalid/expired tokens, and reads `uid`, `email`, and `email_verified`.
4. The backend looks up `users.firebase_uid`. Missing row → `403` for staff, or patient onboarding for a verified patient sign-up.
5. The backend loads `role_id` and the role's permissions. **The client never supplies its role or permissions.**
6. The API returns `{ user: { id, name, role, permissions } }`; `user.id` is `users.id` and `role` is the `roles.code` string. Clients use `role` for navigation and `permissions` for hiding controls. The backend still enforces every action.

Staff accounts are provisioned by an administrator: create the Firebase user first (Admin SDK or invite), then insert `users` + `staff` (+ `doctors` when applicable) in one database transaction. This is why `users.firebase_uid` is `NOT NULL`: the Firebase identity exists before the profile. Seed data has the same requirement — create fictional Firebase users through the Admin SDK or the Auth emulator, then seed the matching rows. This is decision D10.

**Email changes and deprovisioning.** Firebase remains the source of truth for email. The backend stores it lowercase and refreshes `users.email` when a verified token reports a changed address. If the new address already belongs to another row, the request fails with `409` and an administrator resolves it; accounts are never merged silently. To remove a staff member, disable the Firebase user and set `users.is_active = false`; do not delete the row while appointments or clinical history reference it. Hard deletion is blocked by the restrictive foreign keys. Patient account deletion is out of scope for the demo; if it is added, anonymize the profile rather than deleting it so the unique `email` and `firebase_uid` do not block a future re-registration.

**Do not** put authorization in Firebase custom claims as the only source. A custom `role` claim is fine as a cache for the client, but the backend reads `users.role_id` and `role_permissions`. Custom claims can go stale and are not the database's source of truth.

**Impact on the existing clients.** The current repository still posts email and password to `/auth/login` (`website/js/auth.js`) and stores the returned `access_token` (Flutter auth feature). Adopting this design is a HOS-12 / HOS-14 change: both clients must sign in with the Firebase SDK and send the Firebase ID token instead. The database design does not depend on endpoint names, so the schema can be built before that refactor lands.

### 6.2 Role definitions

| Code | Display name | Purpose |
| --- | --- | --- |
| `patient` | Patient | Own profile, own appointments, own clinical records, notifications, Lily assistant; browses doctors and schedules to book |
| `doctor` | Doctor | Own appointments and schedule view, clinical records for patients, prescriptions, lab orders, release results |
| `receptionist` | Receptionist | Patient registration, booking, rescheduling, cancellation, check-in, queue management |
| `administrator` | Administrator | Users, roles, staff, doctors, departments, schedules, statistics |
| `lab_technician` | Lab Technician | Lab order queue, status updates, result uploads; cannot release results |

### 6.3 Proposed permission set

Codes use `module.action`. `_own` means the backend scopes the row to the authenticated patient or doctor; it is not a client-side check.

| Module | Permissions |
| --- | --- |
| Users and roles | `users.manage`, `roles.manage` |
| Staff and departments | `staff.manage`, `departments.manage`, `doctors.read`, `doctors.manage`, `schedules.read`, `schedules.manage` |
| Patients | `patients.read_own`, `patients.update_own`, `patients.read`, `patients.manage` |
| Appointments | `appointments.read_own`, `appointments.read_all`, `appointments.create`, `appointments.reschedule_own`, `appointments.reschedule_any`, `appointments.update_status_own`, `appointments.update_status_any`, `appointments.cancel_own`, `appointments.cancel_any` |
| Queue | `queue.read_own`, `queue.manage` |
| Encounters | `encounters.read_own`, `encounters.read`, `encounters.create` |
| Prescriptions | `prescriptions.read_own`, `prescriptions.read`, `prescriptions.create` |
| Lab orders | `lab_orders.read_own`, `lab_orders.read`, `lab_orders.create`, `lab_orders.update_status` |
| Lab results | `lab_results.read_own`, `lab_results.read`, `lab_results.upload`, `lab_results.release` |
| Cross-cutting | `notifications.read_own`, `statistics.read`, `assistant.use` |

### 6.4 Role → permission matrix

`✓` = granted. Blank = denied.

| Permission | Patient | Doctor | Receptionist | Administrator | Lab Technician |
| --- | :---: | :---: | :---: | :---: | :---: |
| `users.manage` | | | | ✓ | |
| `roles.manage` | | | | ✓ | |
| `staff.manage` | | | | ✓ | |
| `departments.manage` | | | | ✓ | |
| `doctors.read` | ✓ | ✓ | ✓ | ✓ | |
| `doctors.manage` | | | | ✓ | |
| `schedules.read` | ✓ | ✓ | ✓ | ✓ | |
| `schedules.manage` | | | | ✓ | |
| `patients.read_own` | ✓ | | | | |
| `patients.update_own` | ✓ | | | | |
| `patients.read` | | ✓ | ✓ | ✓ | ✓ |
| `patients.manage` | | | ✓ | ✓ | |
| `appointments.read_own` | ✓ | ✓ | | | |
| `appointments.read_all` | | | ✓ | ✓ | |
| `appointments.create` | ✓ | | ✓ | | |
| `appointments.reschedule_own` | ✓ | | | | |
| `appointments.reschedule_any` | | | ✓ | | |
| `appointments.update_status_own` | | ✓ | | | |
| `appointments.update_status_any` | | | ✓ | | |
| `appointments.cancel_own` | ✓ | | | | |
| `appointments.cancel_any` | | | ✓ | | |
| `queue.read_own` | ✓ | ✓ | | | |
| `queue.manage` | | | ✓ | | |
| `encounters.read_own` | ✓ | | | | |
| `encounters.read` | | ✓ | | | |
| `encounters.create` | | ✓ | | | |
| `prescriptions.read_own` | ✓ | | | | |
| `prescriptions.read` | | ✓ | | | |
| `prescriptions.create` | | ✓ | | | |
| `lab_orders.read_own` | ✓ | | | | |
| `lab_orders.read` | | ✓ | | | ✓ |
| `lab_orders.create` | | ✓ | | | |
| `lab_orders.update_status` | | | | | ✓ |
| `lab_results.read_own` | ✓ | | | | |
| `lab_results.read` | | ✓ | | | ✓ |
| `lab_results.upload` | | | | | ✓ |
| `lab_results.release` | | ✓ | | | |
| `notifications.read_own` | ✓ | ✓ | ✓ | ✓ | ✓ |
| `statistics.read` | | | | ✓ | |
| `assistant.use` | ✓ | ✓ | | | |

Transition and scoping rules that the permission names do not express:

- A doctor moves their own `scheduled` appointment to `completed` or `no_show`; reception can do it for any appointment. Patients can only cancel their own and cannot set clinical outcomes.
- `lab_orders.update_status` covers `pending → in_progress → ready_for_review` for the lab technician. Only the doctor's release action sets `released`, together with `lab_results.released_at`.
- For patient requests, `appointments.create` ignores any `patient_id` in the body and uses the authenticated patient. Every `_own` permission is enforced with a SQL predicate on the authenticated identity, never by hiding UI.
- List filters such as `gender` reuse the read permission: `doctors.read` for doctor listings and `patients.read` for patient listings. There is no separate filter permission.
- A `cancelled` appointment frees its slot; `completed` and `no_show` are terminal for that booking.

Deliberate denials:

- **No clinical access for receptionists or administrators.** They can register patients and manage operations without reading diagnoses, prescriptions, or results. If the hospital later needs an administrator to audit clinical access, grant `encounters.read` explicitly and log it.
- **Lab technicians cannot release results.** They upload; a doctor reviews and releases. This matches the flow already implied by the Flutter lab model (`ready_for_review` → `released`).
- **Patients cannot read other patients' rows.** `_own` permissions must be enforced with a `patient_id = current_patient.id` predicate, not only hidden in the UI.
- **Doctors see clinical records but not user/role administration.** Least privilege.
- **Administrators oversee bookings but do not alter them.** They have `appointments.read_all` for statistics and oversight; reception owns create, reschedule, and cancel. This keeps the booking desk with the role that talks to patients.

The team ratified this permission list before implementation (D13). It is seeded by `database/seed/roles_and_permissions.sql`; the schema does not change if a code is renamed — only the seed data does.

---

## 7. Appointment conflict prevention

This is the core acceptance criterion: two appointments must not take the same doctor slot.

### 7.1 Why a unique key is not enough

`UNIQUE (doctor_id, starts_at)` rejects two appointments starting at 09:00. It still allows:

- 09:00–09:30 and 09:15–09:45 (overlapping starts differ);
- 09:00–10:00 and 09:30–09:45 (a short booking inside a long one).

A correct rule is "the doctor's time ranges must not overlap".

### 7.2 Required PostgreSQL constraint

The required declaration is a PostgreSQL **exclusion constraint** on `appointments`, named `appointments_no_doctor_overlap`:

- equality on `doctor_id`;
- overlap (`&&`) on the half-open range `tstzrange(starts_at, ends_at, '[)')`;
- partial predicate `status = 'scheduled'`.

This requires the `btree_gist` extension so that a GiST index can combine a `bigint` equality with a range overlap. It is implemented as `appointments_no_doctor_overlap` in `database/schema.sql`; `database/tests/constraints_test.sql` covers the accepted and rejected cases.

How it behaves:

| Case | Result |
| --- | --- |
| 09:00–09:30 and 09:30–10:00 | **Allowed**: `[)` ranges touch but do not overlap |
| 09:00–09:30 and 09:15–09:45 | Rejected |
| 09:00–10:00 and 09:30–09:45 | Rejected |
| Same doctor, different day | Allowed |
| Different doctors, same time | Allowed |
| Cancelled/no-show appointment at the same time | Allowed; the partial predicate removes it from the index |
| Completed appointment at the same past time | Allowed by the predicate; the time is already past |

The constraint is enforced by the database at insert/update time. Two concurrent bookings for the same slot cannot both commit: PostgreSQL serializes the index check and the loser gets SQLSTATE `23P01` (`exclusion_violation`). The backend maps that to HTTP `409 Conflict` with a message such as "This slot was just booked. Choose another time."

### 7.3 Why the predicate is `status = 'scheduled'`

- `cancelled` and `no_show` must free the slot so reception can rebook it.
- `completed` appointments are historical; they do not need to block future inserts.
- If a cancelled appointment is changed back to `scheduled`, the constraint is re-checked and may reject the update.
- `checked_in` is not an appointment status in this design. Check-in is represented by a `queue_entries` row, avoiding two sources of truth for the same fact.

### 7.4 Optional patient-side guard

The same exclusion pattern, using `patient_id` equality instead of `doctor_id`, can prevent one patient from being in two active appointments at once. It would be a second exclusion constraint with the same half-open range and `status = 'scheduled'` predicate. It is recommended but not required by HOS-9; see decision D17.

### 7.5 Relationship to `schedules`

`schedules` describes recurring availability; `appointments` stores the concrete booked range. There is intentionally **no `schedule_id` on `appointments`**:

- the conflict constraint needs `doctor_id` and the time range on the appointment itself;
- an appointment must survive a schedule edit (a doctor changing Tuesday hours should not rewrite or orphan existing bookings);
- `schedule_id` would duplicate `doctor_id` and require a composite FK to keep them consistent;
- availability is a booking-time business rule: the backend checks that the requested range falls inside an active schedule window, on the right weekday, within `valid_from`/`valid_to`, and that its duration matches `slot_minutes`.

The database guarantees no doctor overlap regardless of schedule changes. The backend guarantees the slot was offered by a schedule. This is decision D4.

### 7.6 Schedule overlap

Two schedule windows for the same doctor can overlap (09:00–12:00 and 10:00–11:00). That would make slot generation ambiguous, but it cannot cause double booking because the appointment exclusion still holds. HOS-9 should reject overlapping windows in the backend. A GiST exclusion over minute-of-day ranges is possible but adds complexity for little demo value; it is listed as a future hardening item in section 10.

### 7.7 Timezone rule

- Store `starts_at` / `ends_at` as `timestamptz` in UTC.
- Interpret `schedules.start_time` / `end_time` and `day_of_week` in `Africa/Cairo`.
- Derive `queue_date` and `encounters.visit_date` in `Africa/Cairo`.
- When generating slots across a DST change, convert each candidate local time to UTC rather than adding fixed 24-hour offsets. Egypt observes DST, so this matters at the transition weekends.

---

## 8. Constraints and indexes summary

### 8.1 All unique constraints

| Table | Constraint |
| --- | --- |
| `roles` | `UNIQUE (code)` |
| `permissions` | `UNIQUE (code)` |
| `role_permissions` | `PRIMARY KEY (role_id, permission_id)` |
| `users` | `UNIQUE (firebase_uid)`, `UNIQUE (email)` |
| `departments` | `UNIQUE (code)`, `UNIQUE (name)` |
| `staff` | `UNIQUE (user_id)`, `UNIQUE (staff_number)` |
| `doctors` | `UNIQUE (staff_id)`, `UNIQUE (license_number)` |
| `patients` | `UNIQUE (user_id)`, `UNIQUE (patient_number)` |
| `schedules` | partial `UNIQUE (doctor_id, day_of_week, start_time) WHERE is_active` |
| `appointments` | `UNIQUE (id, patient_id, doctor_id)` |
| `queue_entries` | `UNIQUE (appointment_id)`, `UNIQUE (doctor_id, queue_date, queue_number)` |
| `encounters` | `UNIQUE (appointment_id)`, `UNIQUE (record_storage_key)` |
| `lab_tests` | `UNIQUE (code)`, `UNIQUE (name)` |
| `lab_orders` | none beyond PK |
| `lab_results` | `UNIQUE (lab_order_id)`, `UNIQUE (result_storage_key)` |
| `audit_logs` | none beyond PK |

`UNIQUE (id, patient_id, doctor_id)` on `appointments` looks redundant because `id` is already unique. It exists solely as the target of the composite foreign keys from `queue_entries` and `encounters`, which keep those rows consistent with their appointment. PostgreSQL requires a unique constraint on the referenced column list.

### 8.2 Check constraints

| Table | Check |
| --- | --- |
| `roles` | `code ~ '^[a-z][a-z0-9_]*$'` |
| `permissions` | `code ~ '^[a-z][a-z0-9_]*\.[a-z][a-z0-9_]*$'` |
| `users` | `email = lower(email)`; `gender IN ('female','male','other','unknown')` |
| `patients` | emergency contact all-or-nothing. `date_of_birth` is checked by the backend (not in the future), not by an immutable `CHECK` |
| `schedules` | `day_of_week BETWEEN 1 AND 7`; `end_time > start_time`; `slot_minutes BETWEEN 5 AND 240`; `valid_to IS NULL OR valid_to >= valid_from` |
| `appointments` | `ends_at > starts_at`; `status IN ('scheduled','completed','cancelled','no_show')` |
| `queue_entries` | `queue_number > 0`; status domain; `called_at >= checked_in_at` when set; `completed_at >= checked_in_at` when set |
| `encounters` | `record_*` fields all null or all set |
| `lab_orders` | status domain |
| `lab_results` | release pair all-or-nothing; `released_at >= uploaded_at` when set |
| `notifications` | `type IN ('booking','lab_result')` |
| `audit_logs` | `jsonb_typeof(metadata) = 'object'` |

### 8.3 Index list

| Index | Purpose |
| --- | --- |
| `users (role_id, gender)` | Role-scoped lists, doctor/patient gender filters, and permission joins; the leading column serves role-only lookups |
| `users (role_id) WHERE is_active` | Active users in a role |
| `staff (department_id)` | Department roster |
| `schedules (doctor_id, day_of_week)` | Slot generation |
| `appointments (doctor_id, starts_at)` | Doctor day view and conflict lookups |
| `appointments (patient_id, starts_at)` | Patient appointment history |
| `appointments` GiST `(doctor_id, tstzrange(...)) WHERE status = 'scheduled'` | The exclusion constraint's index; also speeds overlap queries |
| `queue_entries (doctor_id, queue_date, status)` | Today's queue board |
| `queue_entries (patient_id, queue_date)` | Patient's ticket lookup |
| `encounters (patient_id, visit_date)` | Visit history (mobile `GET /patients/me/encounters`) |
| `encounters (doctor_id, visit_date)` | Doctor's visit history |
| `prescriptions (encounter_id)` | Prescription lookup |
| `prescription_items (prescription_id)` | Item lookup |
| `lab_orders (encounter_id)` | Orders for a visit |
| `lab_orders (status, ordered_at)` | Lab work queue |
| `lab_results (released_by_doctor_id)` | Doctor's released results |
| `lab_results (released_at)` | Released-result feed |
| `notifications (user_id, created_at)` | Notification list |
| `notifications (user_id) WHERE read_at IS NULL` | Unread badge |
| `audit_logs (user_id, occurred_at)` | Actor activity history |
| `audit_logs (entity_type, entity_id)` | History of one record |
| `audit_logs (occurred_at)` | Time-ordered audit review |

### 8.4 Cross-table invariants enforced by the backend

Some rules cannot be expressed as a single-table constraint. They must live in the backend transaction that writes the rows, and they should be covered by integration tests:

| Invariant | Why the database cannot enforce it alone |
| --- | --- |
| A `patient` user has a `patients` row; a staff user has a `staff` row (and a doctor has a `doctors` row) | Conditional dependency on `users.role_id` across tables; a trigger could enforce it, but the backend transaction is simpler and keeps the schema portable |
| A `doctor` user cannot exist without `staff` | `doctors.staff_id` is enforced, but the staff row's user must have the `doctor` role; that is a role/profile pairing rule |
| `lab_orders.status = 'released'` exactly when `lab_results.released_at` is set | Cross-table state machine; update both rows in one transaction |
| `queue_entries.queue_date` equals the appointment's start date in `Africa/Cairo` | Timezone conversion depends on the hospital timezone, not a column |
| An appointment's range falls inside an active `schedules` window and its duration equals `slot_minutes` | Depends on weekday, validity dates, timezone, and the chosen slot |
| `patients.patient_number` and `staff.staff_number` are generated once and never reused | Generation strategy is a backend/service concern; the unique constraints are the final guard |

The database still owns the invariants it *can* express: keys, domains, overlap exclusion, one-ticket-per-appointment, one-result-per-order, and referential integrity.

---

## 9. Decisions requiring team approval

Each item is a real fork in the design. The recommendation is what the rest of this document assumes.

| ID | Decision | Recommendation | Why it matters |
| --- | --- | --- | --- |
| **D1** | One role per user (`users.role_id`) vs many-to-many (`user_roles`) | Single role | Matches the current clients (`user.role` is a string) and the five personas. A doctor who is also an administrator would need a second account or a future junction table. |
| **D2** | Table name `queue` vs `queue_entries` | `queue_entries` | Keeps plural table naming consistent and names a row accurately. Pure rename if the team prefers the brief's literal name. |
| **D3** | `schedules` as recurring weekly windows vs pre-generated concrete slots | Recurring windows | Standard hospital model; no batch job to create slots; `valid_from`/`valid_to` handle schedule changes. Concrete slots are easier to query but need generation and cleanup. Overnight windows (`end_time` before `start_time`) are not supported; split a night shift into two rows. |
| **D4** | No direct FK from `appointments` to `schedules` | No FK; backend validates availability | Appointments survive schedule edits; the exclusion constraint owns conflict prevention. A `schedule_id` would duplicate `doctor_id`. |
| **D5** | Doctor belongs to one department via `staff.department_id` | One department | Avoids duplicating `department_id` on `doctors`. Multi-department requires `staff_departments` later. Appointments do not snapshot the department, so historical reports use the doctor's current department; add `department_id` to `appointments` if historical attribution is required. |
| **D6** | `staff` + `doctors` split | Keep both | The brief requires both tables; `staff` is the employment record, `doctors` adds clinical attributes. |
| **D7** | Name/email/phone on `users` only | Keep on `users` | One source of truth. The API composes `PatientProfile` from `users` + `patients`. |
| **D8** | `date_of_birth` (patients) and `gender` (users) nullable | Nullable now | The current mobile registration does not collect them; patient management can fill them later. Making them `NOT NULL` would block existing sign-up. |
| **D9** | PDF storage outside PostgreSQL | Object storage, key in DB | Keeps the database small and backups fast. The schema stores opaque keys; choosing the provider (local disk vs S3-compatible) is a backend configuration decision that does not change the schema. The bucket/disk is private; the backend authorizes every upload and download and stores objects under opaque keys, never public URLs. |
| **D10** | `firebase_uid` `NOT NULL`; Firebase user created before profile | Create Firebase user first | Strong identity link, no email-based linking. Seed data must create fictional Firebase users or use the emulator. |
| **D11** | A staff member cannot also be a patient under the same account | Accept for v1 | Single role. A doctor who needs care registers a separate patient account. Revisit if the hospital requires otherwise. |
| **D12** | Administrators have no clinical read permission | Deny by default | Privacy under Egypt's Law 151/2020. Grant explicitly if an audit role is needed. |
| **D13** | Permission codes and matrix | Ratified and seeded | Seeded by `database/seed/roles_and_permissions.sql`; the schema is stable and the seed matches the final matrix. |
| **D14** | UTC timestamps + `Africa/Cairo` business timezone | Adopt | Prevents DST bugs and ambiguous `queue_date`/`visit_date`. |
| **D15** | Partial conflict predicate `status = 'scheduled'` | Adopt | Cancelled/no-show slots become bookable again. Completed rows are historical. |
| **D16** | `queue_entries` is per doctor, not per department | Per doctor | Matches appointment ownership and the doctor queue board. Department queues would need a `department_id` and a different numbering scope. |
| **D17** | Optional patient double-booking exclusion | Add if time permits | Extra integrity with one constraint; not required by the acceptance criteria. |
| **D18** | One lab test per `lab_orders` row; test catalog vs free text | Catalog + one test | Matches the current Flutter model (`test_name` per order). A catalog (`lab_tests`) avoids repeated names and supports deactivation; free text is the simpler alternative. Panels would need `lab_order_items`. |
| **D19** | Prescriptions and lab orders hang off `encounters` | Adopt | Avoids repeating `patient_id`/`doctor_id`; one visit is the clinical anchor. |
| **D20** | Audit-log table | Add in HOS-10 (amended) | Originally deferred as not required for the demo. HOS-10 put audit logging in scope, and the team approved `audit_logs` with actor, action, entity, time, and JSON metadata. It is append-only by application convention, not by a database trigger or privilege. |
| **D21** | Single-hospital deployment; no `hospital_id` / tenant column | Single hospital | The brief describes one hospital. Multi-hospital would add `hospital_id` to departments, staff, doctors, patients, schedules, and appointments, and would change every unique key. Confirm before implementation. |
| **D22** | Authorization is enforced by the Node.js backend; no PostgreSQL row-level security in v1 | Backend enforcement | Simpler for the course demo and keeps the schema portable. RLS could be added later as defence in depth, but it would duplicate the permission rules. |
| **D23** | Firebase email/password accounts only; no phone-only or social providers | Email/password for the demo | The current clients already use email/password, and `users.email` is `NOT NULL` and unique. A phone-only provider would make `email` nullable and change the onboarding rule; social providers would add linking rules. Confirm before HOS-12. |
| **D24** | Lily AI has no conversation tables in v1 | Stateless assistant | Lily reads only data the authenticated user may already read. Persisting chat with health data needs retention and access rules; add `assistant_conversations` / `assistant_messages` only if the demo requires history. |
| **D25** | Statistics are computed from operational tables; no summary tables or materialized views in v1 | Query on demand | Keeps one source of truth for counts. Add a materialized view only if the dashboard queries become slow; a summary table would need refresh logic and could drift. |
| **D26** | Gender is person-level on `users`, not duplicated on `patients` or `doctors` | `users.gender` | One source of truth, and doctor/patient lists filter from the same column. The old `patients.gender` is removed. Nullable until collected. |
| **D27** | Doctor gender is visible in authenticated doctor listings; patient gender is permission-gated | Different exposure by permission | Patients choose doctors by gender; patient gender is sensitive demographic data. The column is shared, but exposure goes through `doctors.read` or `patients.read` / `patients.read_own`. |

---

## 10. Deferred modules and extension points

### Lily AI assistant

No tables in v1. Lily is a stateless assistant over data the authenticated user can already read; it must not bypass the permission checks above. If conversation history becomes a requirement, add:

- `assistant_conversations (id, user_id, started_at, ended_at)`
- `assistant_messages (id, conversation_id, role, content, created_at)`

Storing chat that contains health data requires a retention and access policy, so it should not be added casually. This is intentionally out of the HOS-9 schema.

### Administration and statistics

No tables in v1. The admin dashboard aggregates `appointments`, `encounters`, `lab_orders`, and `queue_entries` (counts, no-shows, waiting times, released results). If the queries become slow, add a materialized view later; a statistics table would duplicate data and create a refresh problem. The `statistics.read` permission gates the endpoints.

### Pharmacy and billing

Out of scope per `AGENTS.md`. If the scope changes, the extension points are:

- `medications` (catalog), `pharmacy_stock`, `dispenses`, `dispense_items`;
- `invoices`, `invoice_items`, `payments`.

They would reference `encounters`, `patients`, and `prescriptions`; no core table needs to change.

### Audit retention

`audit_logs` is implemented (section 4.6) and append-only by application convention. Retention, partitioning, and archival are future operational concerns; v1 keeps rows indefinitely, and the backend never updates or deletes them. No database trigger or privilege enforces immutability.

### Schedule exceptions

A future `schedule_exceptions (id, doctor_id, exception_date, start_time, end_time, reason)` for leave and one-off changes. For the demo, end a schedule's `valid_to` and create a new window instead.

### Schedule overlap hardening

A future GiST exclusion over minute-of-day ranges, scoped to the same doctor, weekday, and overlapping validity dates, would reject overlapping schedule windows in the database. v1 validates this in the backend because the appointment exclusion already prevents double booking even if two windows overlap.

### Multi-department staff

A future `staff_departments (staff_id, department_id, is_primary)` junction. v1 keeps one department per staff row.

### Lab panels

A future `lab_order_items (lab_order_id, lab_test_id)` if one order must contain several tests. v1 keeps one test per order to match the app.

---

## 11. Acceptance criteria and review checklist

| Criterion | Status in this design |
| --- | --- |
| ERD covers the whole system | 19 tables: 11 core, 6 clinical, 1 notification, 1 audit; Lily/pharmacy/billing extension points documented |
| Team reviewed and agreed | **Done** — ERD approved and merged; D13 and D20 resolved during implementation |
| Consistent naming | Section 3; `queue_entries` rename called out as D2 |
| Core tables exist in PostgreSQL | **Implemented** in `database/schema.sql`; validated by `database/tests/constraints_test.sql` |
| Clinical, lab, notification, and audit tables exist in PostgreSQL | **Implemented** in `database/schema.sql`; validated by `database/tests/clinical_constraints_test.sql` |
| Two appointments cannot take the same doctor slot | Section 7 exclusion constraint, implemented as `appointments_no_doctor_overlap` |
| Roles cover the five required roles | Section 6.2, seeded in `roles` |
| No passwords in PostgreSQL | `users` has no credential columns; Firebase owns them |
| Roles/permissions not trusted from clients | Backend reads `users.role_id` + `role_permissions`; section 6.1 |
| Framework-independent | Plain relational design; no ORM or framework types |

Review checklist for each team member:

- [ ] Are the five role names and the permission matrix correct for the product?
- [ ] Is one role per user acceptable (D1)?
- [ ] Is `queue_entries` acceptable instead of `queue` (D2)?
- [ ] Are recurring weekly schedules the right model (D3)?
- [ ] Is a doctor limited to one department acceptable (D5)?
- [ ] Are nullable patient demographics acceptable for the demo (D8)?
- [ ] Is PDF storage outside PostgreSQL acceptable (D9)?
- [ ] Can seed data create Firebase users, or should the team use the emulator (D10)?
- [ ] Is email/password the only Firebase sign-in method (D23)?
- [ ] Should administrators be denied clinical reads (D12)?
- [ ] Are these the permission codes to seed (D13)?
- [ ] Is the `status = 'scheduled'` conflict predicate correct (D15)?
- [ ] Is a per-doctor queue correct, or does reception need a department queue (D16)?
- [ ] Is Lily stateless in the demo (D24)?
- [ ] Are statistics computed on demand rather than stored (D25)?
- [ ] Is person-level gender on `users` correct (D26)?
- [ ] Is doctor gender visible while patient gender stays permission-gated (D27)?

Once these are answered, HOS-9 implementation can write the DDL and seed the five roles and permissions. Nothing in this document should be treated as an implemented schema.
