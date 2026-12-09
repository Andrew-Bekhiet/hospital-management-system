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

`seed/roles_and_permissions.sql` contains reference data only, not demo data:

- 5 roles: `patient`, `doctor`, `receptionist`, `administrator`,
  `lab_technician`; all `is_system = true`.
- 40 permissions, exactly the codes in `erd.md` section 6.3.
- 61 grants, exactly the role matrix in section 6.4.

The matrix was ratified before implementation (decision D13). Re-running the
script is safe: existing codes and grants are left untouched.

The `lab_tests` catalog is not seeded: its contents are hospital configuration,
and demo clinical data belongs to HOS-11.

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
`psql` call exits non-zero.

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
- No ORM, framework type, or application code is involved.

## Out of scope

- HOS-11 demo/seed data, including the lab-test catalog contents.
- Backend endpoints, authentication middleware, and permission enforcement.
- PostgreSQL row-level security; triggers for `updated_at`; database
  enforcement of audit immutability (it is an application convention); audit
  retention/partitioning; pharmacy, billing, and Lily AI conversation storage
  (all deferred in the ERD).
