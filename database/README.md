# Database — core and clinical schema

PostgreSQL 15+ implementation of the approved ERD in
[`documentation/database/`](../documentation/database/).

Scope is the 19 tables in the ERD:

**Core (HOS-9):** `roles`, `permissions`, `role_permissions`, `users`,
`departments`, `staff`, `doctors`, `patients`, `schedules`, `appointments`,
`queue_entries`.

**Clinical, lab, and notifications (HOS-10):** `encounters`, `prescriptions`,
`prescription_items`, `lab_tests`, `lab_orders`, `lab_results`,
`notifications`, `audit_logs`.

## Files

| File | Purpose |
| --- | --- |
| `schema.sql` | Extension, all 19 tables, primary keys, foreign keys, checks, indexes, and the appointment exclusion constraint. |
| `seed/roles_and_permissions.sql` | The five built-in roles, the 40 ratified permission codes, and the 61 role grants from `erd.md` section 6.4. Idempotent. |
| `seed/demo_data.sql` | HOS-11 fictional demo dataset: departments, staff, doctors, schedules, patients, appointments in every status, one completed visit with a released lab result, and notifications. Idempotent. |
| `seed/load_demo.sh` | One command: creates the database when missing, applies the schema when empty, then loads reference and demo data. |
| `tests/constraints_test.sql` | Core structural and behavioural validation. Creates temporary fixtures and ends with `ROLLBACK`. |
| `tests/clinical_constraints_test.sql` | Clinical, lab, notification, and audit validation. Also ends with `ROLLBACK`. |

## Running

On a fresh database:

```bash
createdb hms
psql -v ON_ERROR_STOP=1 -d hms -f database/schema.sql
psql -v ON_ERROR_STOP=1 -d hms -f database/seed/roles_and_permissions.sql
psql -v ON_ERROR_STOP=1 -d hms -f database/tests/constraints_test.sql
psql -v ON_ERROR_STOP=1 -d hms -f database/tests/clinical_constraints_test.sql
```

`btree_gist` must be available; it ships with PostgreSQL contrib. The schema
script creates it with `CREATE EXTENSION IF NOT EXISTS btree_gist`, which
requires a role allowed to install extensions.

Load the fictional demo dataset with one command. It creates the database when
missing, applies the schema when the database has no tables, and is safe to
re-run:

```bash
./database/seed/load_demo.sh
```

`PGDATABASE`, `PGHOST`, `PGPORT`, `PGUSER`, and `PGPASSWORD` are honoured; the
database defaults to `hms`.

Disposable Docker alternative:

```bash
docker run --rm -d --name hms-pg \
  -e POSTGRES_PASSWORD=dev -e POSTGRES_DB=hms \
  -v "$PWD/database:/db:ro" -p 127.0.0.1:55432:5432 postgres:16-alpine

docker exec hms-pg psql -U postgres -d hms -v ON_ERROR_STOP=1 -f /db/schema.sql
docker exec hms-pg psql -U postgres -d hms -v ON_ERROR_STOP=1 -f /db/seed/roles_and_permissions.sql
docker exec hms-pg psql -U postgres -d hms -v ON_ERROR_STOP=1 -f /db/tests/constraints_test.sql
docker exec hms-pg psql -U postgres -d hms -v ON_ERROR_STOP=1 -f /db/tests/clinical_constraints_test.sql
```

## What the schema enforces

### Identity and people

- **Identity is Firebase-owned.** `users` stores `firebase_uid`, email, profile,
  role, and status only. There is no password, reset-token, or session column.
- **One role per user.** `users.role_id` is `NOT NULL` and `ON DELETE RESTRICT`.
- **Profiles.** `patients.user_id` and `staff.user_id` are unique and
  `RESTRICT`; `doctors.staff_id` is unique and `RESTRICT`. A doctor reaches a
  department through `staff.department_id`.
- **Gender is person-level.** `users.gender` is nullable with a four-value
  `CHECK`; the composite index `(role_id, gender)` serves role-scoped lists and
  doctor/patient filters.
- **Reference data is protected.** `roles.is_system` marks the five built-in
  roles; `role_permissions` grants cascade when a role or permission is deleted.

### Scheduling

- **No double booking.** See below.
- **Queue consistency.** `queue_entries` allows one ticket per appointment and
  one ticket number per doctor per day, and its composite foreign key keeps the
  ticket's patient and doctor aligned with the appointment when one is present.

### Clinical records

- **A medical record is visit metadata plus a PDF.** `encounters` stores
  `visit_date`, the patient, the doctor, an optional appointment, and an
  object-storage key. It has no diagnosis, vitals, or other structured clinical
  columns.
- **The PDF fields are all-or-nothing.** `record_file_name`,
  `record_content_type`, `record_storage_key`, and `record_uploaded_at` are
  either all `NULL` (no record uploaded yet) or all set. `record_storage_key` is
  unique, so one stored object cannot be claimed twice.
- **One encounter per appointment.** `encounters.appointment_id` is unique, and
  the composite FK `(appointment_id, patient_id, doctor_id)` keeps the
  encounter's patient and doctor aligned with the appointment. `MATCH SIMPLE`
  skips the FK for walk-in encounters with `appointment_id = NULL`.
- **Prescriptions belong to the visit.** `prescriptions` references
  `encounters`; `prescription_items` references `prescriptions` and cascades on
  delete. Patient and doctor are derived from the encounter, not duplicated.

### Labs

- **Catalog + orders.** `lab_tests` is the orderable catalog (`code` and `name`
  unique, `is_active` for retirement without deleting history). `lab_orders`
  references one encounter and one catalog test, and its status is
  `pending`, `in_progress`, `ready_for_review`, or `released`.
- **One result per order.** `lab_results.lab_order_id` is unique and cascades
  when the order is deleted. The result PDF exists as soon as the technician
  uploads it, so the `result_*` fields are `NOT NULL`.
- **Release is a pair.** `released_by_doctor_id` and `released_at` are both
  `NULL` or both set, and `released_at` cannot precede `uploaded_at`. The API
  exposes a result only once it is released.

### Notifications and audit

- **Notifications are per recipient.** `user_id` cascades on delete, `type` is
  `booking` or `lab_result`, and `read_at IS NULL` means unread. A partial index
  on unread rows serves the inbox badge.
- **Audit entries are append-only by application convention.** `audit_logs`
  records the actor, action, entity type, optional entity id, time, and JSON
  metadata. There is no `updated_at`; the backend inserts and never updates or
  deletes. **No database trigger or privilege enforces immutability** — the
  table accepts `UPDATE` and `DELETE` for any role with those grants, so the
  convention must be upheld by the backend. `entity_id` has no foreign key
  because the target table varies.

### Appointment double-booking guard

```sql
EXCLUDE USING gist (
    doctor_id WITH =,
    tstzrange(starts_at, ends_at, '[)') WITH &&
) WHERE (status = 'scheduled')
```

The `[)` range is half-open, so 09:00–09:30 and 09:30–10:00 are adjacent and
allowed. The partial predicate keeps `cancelled`, `no_show`, and `completed`
rows out of the index, so a released slot can be booked again. A conflicting
insert or update fails with SQLSTATE `23P01` (`exclusion_violation`), which the
backend should map to HTTP `409 Conflict`.

### Composite foreign keys

`queue_entries (appointment_id, patient_id, doctor_id)` and
`encounters (appointment_id, patient_id, doctor_id)` reference
`appointments (id, patient_id, doctor_id)`. PostgreSQL's default `MATCH SIMPLE`
skips the check when `appointment_id` is `NULL`, which is the walk-in case. When
an appointment is present, a mismatched patient or doctor is rejected.

## Seed data

### Reference data — `seed/roles_and_permissions.sql`

- 5 roles: `patient`, `doctor`, `receptionist`, `administrator`,
  `lab_technician`; all `is_system = true`.
- 40 permissions, exactly the codes in `erd.md` section 6.3.
- 61 grants, exactly the role matrix in section 6.4.

The matrix was ratified before implementation (decision D13). Re-running the
script is safe: existing codes and grants are left untouched.

### Demo data — `seed/demo_data.sql`

`seed/load_demo.sh` is the one-command entry point: it creates the database when
missing, applies `schema.sql` when the database has no tables, then loads
reference and demo data. Running it again updates the same rows; it never
duplicates them and does not fail.

Every value is fictional, per Egypt's Law 151/2020: invented names, phone
numbers, addresses, staff and patient numbers, and clinical records. The
dataset contains:

- 10 departments: Cardiology, Dermatology, Pediatrics, Neurology, Internal
  Medicine, Orthopedics, Ophthalmology, ENT, Laboratory, Administration.
- 9 doctors, one in each clinical department (two in Cardiology), with 18
  recurring weekly schedule windows; every doctor works on Monday.
- 17 accounts covering all five roles: 5 patients, 9 doctors, 1 receptionist,
  1 administrator, 1 lab technician.
- 7 appointments covering every status: 4 `scheduled`, 1 `completed`,
  1 `cancelled`, 1 `no_show`.
- 3 lab catalog entries: CBC, LFT, LIPID.
- One completed visit for Mariam Adel: an encounter with an uploaded visit
  record, a two-item prescription, and a CBC order with an uploaded and
  released result. Both files download as PDFs from the API.
- 2 notifications for the demo patient: an unread booking confirmation and a
  read lab-result notice.

Demo accounts:

| Role | Email | Firebase UID |
| --- | --- | --- |
| patient | `mariam@example.com` | `demo-patient-mariam` |
| doctor | `hana.mostafa@demo.hms` | `demo-doctor-hana` |
| receptionist | `nour.hassan@demo.hms` | `demo-reception-nour` |
| administrator | `dina.kamal@demo.hms` | `demo-admin-dina` |
| lab_technician | `tarek.samir@demo.hms` | `demo-lab-tarek` |

Firebase owns passwords. The seed creates the matching PostgreSQL profiles only;
it cannot create Firebase users without a service account. Before the demo,
create these users in Firebase Authentication with the same UIDs and a shared
demo password.

**Known gap:** until those Firebase users exist, "each role has an account that
can log in" is only partially met. The PostgreSQL side is ready; account
provisioning in Firebase is a manual prerequisite. No password, reset token, or
session is stored in PostgreSQL by design.

Demo dates are anchored to the week of 14 December 2026 (Africa/Cairo), matching
the project demo.

## Validation

### Core — `tests/constraints_test.sql` (77 assertions)

- All 19 expected tables exist, no unexpected public tables do, and the exact
  count is 19; 10 core identity keys use `bigint GENERATED ALWAYS`; no
  credential-like columns; `btree_gist` is installed.
- The exclusion constraint has the expected equality, range, half-open bound,
  and `status = 'scheduled'` predicate.
- All named indexes exist, including the two partial indexes.
- All 13 core foreign keys exist with the documented `RESTRICT`/`CASCADE`
  actions.
- All 15 core unique constraints and 15 check constraints exist.
- Domain checks reject bad role/permission codes, uppercase email, invalid
  gender, invalid schedule/queue/appointment statuses, bad slot lengths, bad
  validity dates, bad queue numbers, and reversed timestamps.
- Unique keys reject duplicate users, profiles, staff numbers, license numbers,
  patient numbers, active schedule windows, and queue tickets.
- Overlapping scheduled appointments for one doctor are rejected; adjacent,
  different-doctor, and different-day bookings are accepted.
- `cancelled`, `no_show`, and `completed` appointments free their slot, and
  moving one back to `scheduled` re-checks the constraint.
- The queue composite FK rejects a mismatched patient or doctor, while walk-ins
  with `appointment_id = NULL` are accepted.
- Delete rules block removing referenced patients, users, roles, departments,
  and doctors; role and permission deletion cascades grants.
- Timestamp, status, and identity defaults behave as specified.

### Clinical — `tests/clinical_constraints_test.sql` (50 assertions)

- All 8 clinical tables exist with identity keys and no credential columns.
- All 12 clinical foreign keys exist with the documented delete actions.
- The 6 clinical unique constraints and 6 check constraints exist, along with
  all 13 indexes, including the partial unread-notification index.
- An encounter stores a complete PDF reference; partial records (one of four or
  three of four fields) are rejected; a complete record can be cleared only as a
  whole.
- Duplicate storage keys and a second encounter for the same appointment are
  rejected.
- The encounter composite FK rejects a mismatched patient or doctor, while a
  matching appointment and a walk-in encounter are accepted.
- Encounters restrict deleting their patient, doctor, or appointment.
- Prescription items cascade when their prescription is deleted; prescriptions
  restrict deleting their encounter.
- Lab catalog codes and names are unique; invalid order statuses are rejected;
  order and result foreign keys reject orphans.
- One result per order, unique result storage key, release pair, and
  `released_at >= uploaded_at` are enforced.
- A lab order delete cascades its result; an uploader with a result cannot be
  deleted.
- Notifications default to unread, reject unknown types, and cascade when the
  recipient is deleted.
- Audit metadata defaults to `{}`, must be a JSON object, allows a null
  `entity_id`, and restricts deleting its actor.

Both scripts end with `ROLLBACK`. A failed assertion raises an exception, so the
`psql` call exits non-zero. They pass on a fresh schema and on a database that
already contains the demo dataset; test fixtures use `t_`-prefixed roles and
lab tests so they cannot collide with seeded rows.

### Demo data — `seed/load_demo.sh`

Validated on PostgreSQL 16.16 by loading a fresh database with the one command,
then running it three more times:

- From scratch, it creates the database, applies `schema.sql`, and loads
  reference and demo data in one invocation.
- Re-runs exit `0` and leave identical row counts: 17 users, 12 staff, 9
  doctors, 10 departments, 5 patients, 18 schedules, 7 appointments, 1
  encounter, 1 prescription, 2 items, 3 lab tests, 1 lab order, 1 lab result,
  and 2 notifications.
- A second CBC order on the demo encounter does not break a re-run: the loader
  matches the demo order by visit date and `ordered_at`, so the result storage
  key stays unique and the extra order is left untouched.
- All five roles have a PostgreSQL demo profile (Firebase users are provisioned
  separately); all four appointment statuses appear; the CBC order is `released`
  with a released result.
- Both constraint suites still pass against the seeded database: 77 core and
  50 clinical assertions.

## Design notes

- Timestamps are `timestamptz`, stored in UTC. `schedules.start_time` /
  `end_time`, `queue_entries.queue_date`, `encounters.visit_date`, and
  `prescriptions.prescribed_on` are hospital-local `Africa/Cairo` values; the
  backend performs the conversion. For lab orders and results, the API derives
  the Cairo date part of `ordered_at` / `released_at` for the client.
- `updated_at` has a `now()` default but no trigger: the backend sets it on
  every update, as decided in `erd.md` section 3. `audit_logs` has no
  `updated_at` because it is append-only.
- PDFs live in object storage. The database keeps only the display name, content
  type, storage key, and upload time.
- Deletion is `RESTRICT` for reference data and history, and `CASCADE` only for
  rows owned by their parent: role grants, prescription items, lab results, and
  notifications.
- **D20 amended.** The ERD deferred `audit_logs` as a future table. HOS-10 put
  it in scope, and the design was approved before implementation: `user_id`
  `NOT NULL` with `RESTRICT`, `entity_id bigint` nullable, `metadata jsonb`
  defaulting to `{}`, and indexes on `(user_id, occurred_at)`,
  `(entity_type, entity_id)`, and `occurred_at`. Append-only behaviour is an
  application convention, not a trigger or privilege rule.
- Demo rows are identifiable: every seeded user has a `demo-` Firebase UID and
  either a `@demo.hms` or `@example.com` email. The loader updates these rows
  and never deletes data.
- No ORM, framework type, or application code is involved.

## Out of scope

- Backend endpoints, authentication middleware, and permission enforcement.
- PostgreSQL row-level security; triggers for `updated_at`; database
  enforcement of audit immutability (it is an application convention); audit
  retention/partitioning; pharmacy, billing, and Lily AI conversation storage
  (all deferred in the ERD).
