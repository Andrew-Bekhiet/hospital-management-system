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

## API contract

[`documentation/api-contract.md`](../documentation/api-contract.md) is generated from the OpenAPI document. Do not edit it by hand: run `npm run docs:api` after changing a route, schema, permission, or example. `npm test` fails when the document, the Express routes, the database seed grants, or `documentation/database/erd.md` section 6.4 drift apart. The same contract is served by Swagger UI and `/api/openapi.json`.

## Authentication (HOS-12)

The API uses Firebase Authentication. Credentials are owned by Firebase; PostgreSQL stores only profiles linked by `users.firebase_uid`. On every authenticated request the backend verifies the token with Firebase, checks token revocation, then loads the role, permissions and `is_active` flag from PostgreSQL. Client-supplied roles and permissions are never trusted.

### Auth endpoints

| Method | Path                   | Auth   | Purpose                                                                                                                            |
| ------ | ---------------------- | ------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| `POST` | `/auth/register`       | public | Create a Firebase account, user and patient profile, then return a session. The role is always `patient`.                          |
| `POST` | `/auth/login`          | public | Sign in with email and password; returns a Firebase ID token and the database role/permissions. Deactivated accounts are rejected. |
| `POST` | `/auth/logout`         | bearer | Revoke the user's refresh tokens; existing ID tokens stop working for this API.                                                    |
| `GET`  | `/auth/me`             | bearer | Current user, role, permissions and linked patient/doctor IDs.                                                                     |
| `POST` | `/auth/password-reset` | public | Ask Firebase to send a reset email. Always returns the same message.                                                               |

### Administrator employee management

These endpoints require `users.manage` and `staff.manage`, which the seeded `administrator` role has:

| Method  | Path                   | Purpose                                                                                                                              |
| ------- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `GET`   | `/admin/employees`     | List employees. Filters: `role`, `is_active`, `q`.                                                                                   |
| `POST`  | `/admin/employees`     | Create an employee (Firebase account + user + staff, plus doctor profile when `role_code` is `doctor`).                              |
| `PATCH` | `/admin/employees/:id` | Activate/deactivate (`is_active`) and/or reassign `role_code`. Administrators cannot deactivate themselves or change their own role. |

Only the five project roles exist: `patient`, `doctor`, `receptionist`, `administrator`, `lab_technician`. Patients self-register through `/auth/register`; employee accounts are created by an administrator.

### Modes

- `AUTH_MODE=firebase` (production): set `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY` and `FIREBASE_API_KEY` from a Firebase service account and the Web API key. `FIREBASE_AUTH_EMULATOR_HOST` and `FIREBASE_AUTH_BASE_URL` are available for emulator/stub testing.
- `AUTH_MODE=dev` (default locally): email/password login accepts `DEV_AUTH_PASSWORD`, and every authenticated endpoint also accepts `Authorization: Bearer dev:<firebase_uid>` (for example `dev:demo-patient-mariam`). The backend still loads role, permissions and `is_active` from PostgreSQL.

Demo PostgreSQL profiles (`database/seed/demo_data.sql`) do not create Firebase users. To sign in against a real Firebase project, provision matching Firebase accounts whose UIDs equal the seeded `firebase_uid` values, or use dev mode for the demo.

## Notifications and statistics

| Method  | Path                       | Permission               | Description                                                 |
| ------- | -------------------------- | ------------------------ | ----------------------------------------------------------- |
| `GET`   | `/notifications`           | `notifications.read_own` | The caller's notifications, newest first                    |
| `PATCH` | `/notifications/{id}/read` | `notifications.read_own` | Mark one of the caller's notifications as read              |
| `POST`  | `/lab-orders/{id}/release` | `lab_results.release`    | Release an uploaded result and notify the patient           |
| `GET`   | `/admin/statistics`        | `statistics.read`        | Appointments per day/department, no-shows and patient count |

Booking, rescheduling and cancelling an appointment insert a `booking` notification for the patient. Releasing a lab result inserts a `lab_result` notification. Notifications are stored in PostgreSQL only; push delivery is not implemented. Users can read and mark only their own notifications.

`GET /admin/statistics` accepts optional `from` and `to` dates (`YYYY-MM-DD`) and defaults to the last 30 days in `Africa/Cairo`. It returns `appointments_per_day`, `appointments_per_department`, `no_shows` and `patient_count`.

## Lily assistant

`POST /api/v1/lily/chat` requires a Firebase bearer token with the existing `assistant.use` permission (patient and doctor roles). Send `{ "message": "...", "history": [] }`; `history` is optional and contains up to 12 prior `{ "role": "user" | "lily", "text": "...", "clarifying"?: boolean }` turns, oldest first. The response is Lily's reply, suggested department, clarification/emergency flags, and emergency phone numbers when relevant. The API does not persist conversation history or load clinical records. Do not send names, identifiers, or clinical-record details. Messages not matched by local emergency phrase detection are sent to Gemini. Set `GEMINI_API_KEY` in `.env`; Lily falls back to reception and emergency guidance when Gemini is unavailable.
