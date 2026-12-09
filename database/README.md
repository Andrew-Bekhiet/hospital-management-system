# Database — HOS-9 core schema

PostgreSQL 15+ implementation of the approved ERD in
[`documentation/database/`](../documentation/database/).

Scope is the 11 core identity, people, and scheduling tables:

`roles`, `permissions`, `role_permissions`, `users`, `departments`, `staff`,
`doctors`, `patients`, `schedules`, `appointments`, `queue_entries`.

The HOS-10 clinical and notification tables (`encounters`, `prescriptions`,
`prescription_items`, `lab_tests`, `lab_orders`, `lab_results`,
`notifications`) are designed in the ERD but **not implemented here**.

## Files

| File | Purpose |
| --- | --- |
| `schema.sql` | Extension, tables, primary keys, foreign keys, checks, indexes, and the appointment exclusion constraint. |
| `seed/roles_and_permissions.sql` | The five built-in roles, the 40 ratified permission codes, and the 61 role grants from `erd.md` section 6.4. Idempotent. |
| `tests/constraints_test.sql` | Structural and behavioural validation. Creates temporary fixtures and ends with `ROLLBACK`, so it leaves no rows behind. |

## Running

On a fresh database:

```bash
createdb hms
psql -v ON_ERROR_STOP=1 -d hms -f database/schema.sql
psql -v ON_ERROR_STOP=1 -d hms -f database/seed/roles_and_permissions.sql
psql -v ON_ERROR_STOP=1 -d hms -f database/tests/constraints_test.sql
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
```

## What the schema enforces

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
- **No double booking.** See below.
- **Queue consistency.** `queue_entries` allows one ticket per appointment and
  one ticket number per doctor per day, and its composite foreign key keeps the
  ticket's patient and doctor aligned with the appointment when one is present.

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

### Queue composite foreign key

`queue_entries (appointment_id, patient_id, doctor_id)` references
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

Demo patients, staff, appointments, and queues belong to HOS-11 and are not
seeded here.

## Validation

`tests/constraints_test.sql` runs 77 assertions on a fresh database:

- 11 tables exist; 10 identity keys use `bigint GENERATED ALWAYS`; no
  credential-like columns; `btree_gist` is installed.
- The exclusion constraint has the expected equality, range, half-open bound,
  and `status = 'scheduled'` predicate.
- All named indexes exist, including the two partial indexes.
- All 13 foreign keys exist with the documented `RESTRICT`/`CASCADE` actions.
- All 15 unique constraints and 15 check constraints exist.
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

The script ends with `ROLLBACK`. A failed assertion raises an exception, so the
`psql` call exits non-zero.

## Design notes

- Timestamps are `timestamptz`, stored in UTC. `schedules.start_time` /
  `end_time`, `queue_entries.queue_date`, and `visit_date` are hospital-local
  `Africa/Cairo` values; the backend performs the conversion.
- `updated_at` has a `now()` default but no trigger: the backend sets it on
  every update, as decided in `erd.md` section 3.
- Deletion is `RESTRICT` for reference data and history, and `CASCADE` only for
  rows owned by their parent (`role_permissions` here; clinical children in
  HOS-10).
- No ORM, framework type, or application code is involved.

## Out of scope

- HOS-10 clinical and notification tables.
- HOS-11 demo/seed data.
- Backend endpoints, authentication middleware, and permission enforcement.
- PostgreSQL row-level security, audit logging, pharmacy, billing, and Lily AI
  conversation storage (all deferred in the ERD).
