# Backend API

Node.js + Express REST API for the Hospital Management System, serving endpoints under `/api/v1/` backed by PostgreSQL (`database/schema.sql`).

## Requirements

- Node.js 22+
- PostgreSQL 15+ with `btree_gist` (see `database/schema.sql` and `documentation/database/erd.md`)

## Setup

```bash
cd backend
cp .env.example .env
npm install
npm start
```

- API base URL: `http://localhost:8000/api/v1`
- Swagger UI: `http://localhost:8000/api/docs` (also `/api/v1/docs`)
- OpenAPI JSON: `http://localhost:8000/api/openapi.json`

## Checks

```bash
npm run lint
npm test
```

## Authentication (until HOS-12 lands)

Production verifies Firebase ID tokens via Firebase Admin SDK (`AUTH_MODE=firebase`).
In local development (`AUTH_MODE=dev`), pass `Authorization: Bearer dev:<firebase_uid>` (for example `dev:demo-patient-mariam`, `dev:demo-doctor-hana`, `dev:demo-reception-nour`); the backend still loads the user's role and permissions directly from PostgreSQL and never trusts client-supplied roles.

## Notifications and statistics

| Method  | Path                       | Permission               | Description                                                 |
| ------- | -------------------------- | ------------------------ | ----------------------------------------------------------- |
| `GET`   | `/notifications`           | `notifications.read_own` | The caller's notifications, newest first                    |
| `PATCH` | `/notifications/{id}/read` | `notifications.read_own` | Mark one of the caller's notifications as read              |
| `POST`  | `/lab-orders/{id}/release` | `lab_results.release`    | Release an uploaded result and notify the patient           |
| `GET`   | `/admin/statistics`        | `statistics.read`        | Appointments per day/department, no-shows and patient count |

Booking, rescheduling and cancelling an appointment insert a `booking` notification for the patient. Releasing a lab result inserts a `lab_result` notification. Notifications are stored in PostgreSQL only; push delivery is not implemented. Users can read and mark only their own notifications.

`GET /admin/statistics` accepts optional `from` and `to` dates (`YYYY-MM-DD`) and defaults to the last 30 days in `Africa/Cairo`. It returns `appointments_per_day`, `appointments_per_department`, `no_shows` and `patient_count`.
