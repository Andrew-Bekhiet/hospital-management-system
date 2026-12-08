# Database design

Design artifacts for the Hospital Management System database. **Nothing here is implemented yet:** no DDL, no migrations, no seed SQL, no backend code.

| File | Purpose |
| --- | --- |
| `erd.dbml` | Complete logical ERD source. Open in <https://dbdiagram.io> for the full canvas with all 18 tables and relationships. |
| `erd.md` | Review document: entity catalogue, keys, cardinalities, constraints, indexes, role matrix, Firebase boundary, and the decision register. |

Where the two differ, `erd.md` is normative for constraints DBML cannot express: partial indexes, the appointment exclusion constraint, and `CHECK` domains.

Task: **HOS-9 — ERD and core schema**. Clinical and notification tables belong to HOS-10 but are already modelled so their names and keys do not change later.

---

## Reading order

1. `erd.md` section 1 (scope) and section 3 (conventions).
2. `erd.md` section 4 (entities) with `erd.dbml` open beside it.
3. `erd.md` section 5 (relationships).
4. `erd.md` section 6 (roles/permissions/Firebase) and section 7 (double-booking).
5. `erd.md` section 9 (decisions) — this is what the team must approve.

---

## Domain views

The DBML file is the complete ERD. These smaller diagrams are for review conversation; they omit most attributes.

### Identity, access, and people

```mermaid
erDiagram
  ROLES ||--o{ USERS : "assigned to"
  ROLES ||--o{ ROLE_PERMISSIONS : "grants"
  PERMISSIONS ||--o{ ROLE_PERMISSIONS : "granted by"
  USERS ||--o| PATIENTS : "has patient profile"
  USERS ||--o| STAFF : "has staff profile"
  DEPARTMENTS ||--o{ STAFF : "employs"
  STAFF ||--o| DOCTORS : "has doctor profile"
```

### Scheduling

```mermaid
erDiagram
  DOCTORS ||--o{ SCHEDULES : "available"
  PATIENTS ||--o{ APPOINTMENTS : "books"
  DOCTORS ||--o{ APPOINTMENTS : "serves"
  APPOINTMENTS ||--o| QUEUE_ENTRIES : "checks in as"
  PATIENTS ||--o{ QUEUE_ENTRIES : "waits in"
  DOCTORS ||--o{ QUEUE_ENTRIES : "calls"
```

### Clinical (HOS-10)

```mermaid
erDiagram
  PATIENTS ||--o{ ENCOUNTERS : "has visits"
  DOCTORS ||--o{ ENCOUNTERS : "records"
  APPOINTMENTS ||--o| ENCOUNTERS : "produces"
  ENCOUNTERS ||--o{ PRESCRIPTIONS : "issues"
  PRESCRIPTIONS ||--o{ PRESCRIPTION_ITEMS : "contains"
  ENCOUNTERS ||--o{ LAB_ORDERS : "requests"
  LAB_TESTS ||--o{ LAB_ORDERS : "ordered as"
  LAB_ORDERS ||--o| LAB_RESULTS : "yields"
  USERS ||--o{ NOTIFICATIONS : "receives"
```

---

## Core model in one paragraph

Firebase Authentication proves identity; `users.firebase_uid` links that identity to a PostgreSQL profile. Every user has exactly one role, and roles grant permissions through `role_permissions`; the five seeded roles cover the product. Gender is stored once on `users`, so doctor and patient lists filter from the same column. A patient has a `patients` profile; every employee has a `staff` profile, and a doctor is a 1:1 specialization of staff. Each doctor has recurring weekly `schedules`; `appointments` store the concrete booked range and are protected by a PostgreSQL exclusion constraint so the same doctor cannot have two active appointments whose time ranges overlap. A checked-in appointment (or a walk-in) produces one `queue_entries` row — one ticket — numbered per doctor per day. Clinical visits are `encounters` with PDF metadata; prescriptions, lab orders, and released lab results hang off the encounter, and notifications are addressed to a user.

---

## Status

- [x] ERD drafted
- [ ] Team review and agreement (see `erd.md` section 9)
- [ ] HOS-9 DDL and role/permission seed
- [ ] HOS-10 clinical and notification DDL
- [ ] Fictional seed data

Do not write migrations from this design until the decision register is resolved.
