# HOS-29 User Journeys

User-journey documentation for the five HMS roles. It separates what is implemented today from what exists only in the API contract, the database schema, or a static mock.

**Verified against:** `master` at `d6dce79` (2026-12-11), API contract v1.1.

> **Mermaid Live:** each role file contains one or more fenced `mermaid` blocks. Copy a single block into the Mermaid editor, not the whole Markdown file.

## Scope

This documentation covers:

- the patient journey in the Flutter app;
- the receptionist, doctor, lab technician, and administrator journeys;
- the API calls, role permissions, and status transitions behind each step;
- Given/When/Then acceptance scenarios for the important success and failure paths;
- implementation gaps that must be closed before a journey can be demonstrated end to end.

It does not change application code, the API contract, or the database schema.

## Terminology

| Term | Meaning in HMS |
| --- | --- |
| **Encounter** | One clinical visit. It links a patient, a doctor, an optional appointment, the visit date, and an optional uploaded PDF. |
| **Check-in** | The receptionist action that puts an appointment or a walk-in patient into the daily queue. |
| **Queue Number** | The per-doctor, per-date sequence assigned at Check-in. It is not a global ticket number. |
| **Lab Order** | A doctor's request for a lab test on an Encounter. Statuses: `pending`, `in_progress`, `ready_for_review`, `released`. |
| **Released Result** | A lab result after the owning doctor releases it. The patient can then see its metadata and receives a notification. |
| **Medical record** | The patient-visible record of a visit: **visit date, doctor, and uploaded PDF**. |

## Roles and clients

| Role | API code | Client today | Entry point |
| --- | --- | --- | --- |
| Patient | `patient` | Flutter app | Self-registration in the app. The staff website has no sign-up. |
| Receptionist | `receptionist` | Staff website, currently a static mock | Staff login page, then front-desk pages. |
| Doctor | `doctor` | No doctor pages on the staff website | API only until a doctor UI exists. |
| Lab Technician | `lab_technician` | No lab pages on the staff website | API only; the lab workflow itself is not implemented. |
| Administrator | `administrator` | No administrator pages on the staff website | API only until an admin UI exists. |

Patients create their own accounts through `POST /auth/register`. Receptionists create walk-in patients through `POST /patients`. The website has no registration page and no API integration yet.

## Status legend

| Tag | Meaning |
| --- | --- |
| **Implemented** | The API and the named client both perform the step. |
| **API only** | The endpoint works, but the client screen is missing, static, or not wired. |
| **Partial** | Some of the step works, but a required read, write, or download is missing. |
| **Mock** | The client shows canned data and never reaches the backend. |
| **By design** | The capability is intentionally not available to this role. |
| **Blocked** | No endpoint or screen exists; the scenario cannot be executed yet. |

## How the five roles interact

Solid edges show the intended role handoff or an API call that exists. Dashed edges are missing, mocked, or not wired. The staff website itself is static even where the API behind it works; the role files mark those steps **API only**.

```mermaid
flowchart LR
  Patient["Patient"]
  Reception["Receptionist"]
  Doctor["Doctor"]
  Lab["Lab Technician"]
  Admin["Administrator"]

  App["Flutter patient app"]
  Web["Staff website - static mock"]
  API["HMS API /api/v1"]
  DB[("PostgreSQL")]

  Patient -->|"self-registers, books, cancels"| App
  App -->|"JSON over HTTPS"| API

  Reception -->|"walk-in, booking, Check-in, queue"| Web
  Doctor -->|"schedule, medical summary, release"| Web
  Lab -->|"Lab Order processing"| Web
  Admin -->|"staff, departments, schedules, statistics"| Web
  Web -.->|"API integration not implemented"| API

  Reception -->|"Check-in creates Queue Number"| API
  Doctor -->|"release Released Result"| API
  Admin -->|"administration"| API
  Lab -.->|"no lab endpoints"| API

  Doctor -.->|"Lab Order creation not implemented"| Lab
  Lab -.->|"result upload not implemented"| Doctor
  Doctor -->|"Released Result"| Patient
  Reception -->|"Queue Number"| Patient

  API --> DB
  API -.->|"notification"| Patient
```

## Journey index

| Role | File | What works today | Main gap |
| --- | --- | --- | --- |
| Patient | [patient.md](patient.md) | Self-registration, profile, browse doctors, book/reschedule/cancel, Queue Number read, notifications read | Health records are mock; Encounter and PDF APIs are missing; Lily chat screen is empty. |
| Receptionist | [receptionist.md](receptionist.md) | Walk-in registration, booking, Check-in, Queue Number, queue transitions (API) | Staff website buttons are static and make no API calls. |
| Doctor | [doctor.md](doctor.md) | Daily/weekly schedule, own queue, medical summary, appointment status, Released Result | No Encounter, PDF, prescription, or Lab Order creation; no doctor UI. |
| Lab Technician | [lab-technician.md](lab-technician.md) | Login, patient demographics read, permission boundary | No lab queue, status update, or result upload endpoint; release is doctor-only. |
| Administrator | [administrator.md](administrator.md) | Employees, departments, doctor schedules, statistics (API) | No administrator UI; website is a receptionist mock. |

## Implementation gaps at a glance

| Area | Backend API | Patient app | Staff website | Impact |
| --- | --- | --- | --- | --- |
| Staff authentication | Implemented | n/a | Login page is a demo only | Staff cannot sign in to a working website. |
| Patient self-registration | Implemented | Implemented | No sign-up, by design | Correct boundary. |
| Walk-in registration | Implemented | n/a | Static form only | Receptionist journey is API-only. |
| Booking and rescheduling | Implemented | Implemented | Static flow only | Patient journey works; front-desk UI does not. |
| Check-in and queue | Implemented | Read-only Queue Number | Static queue board only | Receptionist must use the API. |
| Encounter creation | Missing | Mock list | No screen | Doctor cannot record a visit. |
| Visit PDF upload/download | Missing | Mock PDF | No screen | Medical record cannot be completed or downloaded. |
| Prescription creation | Missing | Mock list | No screen | Doctor cannot prescribe through HMS. |
| Lab Order creation | Missing | Mock list | No screen | Doctor cannot order a test through HMS. |
| Lab queue and result upload | Missing | Mock list | No lab pages | Lab Technician journey is blocked. |
| Released Result | Release endpoint only | Mock download | No screen | Patient notification works; the result file is not downloadable. |
| Notifications | Implemented | List only; no mark-read action | No screen | Read state cannot be changed from the app. |
| Lily assistant | `POST /lily/chat` implemented | Chat screen is empty | No screen | API testable, not demoable in the app. |
| Administration | Implemented | n/a | No admin pages | All administrator work is API-only. |
| Statistics | Implemented | n/a | Static receptionist dashboard | Admin statistics are API-only. |

## Acceptance scenario convention

Each scenario has a status tag so testers know whether it can be run now:

- **Implemented** — run it through the app or API.
- **API only** — run it with an HTTP client or integration test; the UI step is missing.
- **Blocked** — do not run it as a product test until the missing endpoint or screen exists.
- **Mock** — the screen shows canned data; it is a UI smoke test, not an integration test.

Format:

```text
Given <precondition>
When <action>
Then <observable result>
```

Failure scenarios are marked explicitly. Where the API is the only usable surface, the scenario names the endpoint and expected status code.

## Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Patient | `mariam@example.com` | `demo-patient-mariam` |
| Doctor | `hana.mostafa@demo.hms` | `demo-doctor-hana` |
| Receptionist | `nour.hassan@demo.hms` | `demo-reception-nour` |
| Administrator | `dina.kamal@demo.hms` | `demo-admin-dina` |
| Lab Technician | `tarek.samir@demo.hms` | `demo-lab-tarek` |

The doctor, receptionist, administrator, and lab technician accounts use the staff login. The patient account uses the Flutter app.

## Sources verified

- `documentation/api-contract.md` — endpoint index, permissions, status codes, and examples.
- `documentation/database/erd.md` and `database/schema.sql` — roles, tables, statuses, and constraints.
- `database/seed/roles_and_permissions.sql` — role grants.
- `database/seed/demo_data.sql` — demo accounts and seeded clinical data.
- `backend/src/features/` — appointment, queue, patient, lab, notification, and employee behavior.
- `backend/test/` — booking conflicts, queue transitions, medical-summary scoping, release rules, and statistics.
- `mobile/lib/app/app_routes.dart` and `mobile/lib/features/` — patient screens and mock endpoints.
- `website/` — static front-desk pages and the absence of API calls.

## Assumptions and limits

- The API is the source of truth. A missing permission is a denial; clients must not enforce business rules locally.
- "Today" means today in `Africa/Cairo`.
- The staff website is a visual prototype. Its buttons and forms do not call the API, even where the API endpoint exists.
- The patient app uses mock endpoints for health records and has an empty Lily chat screen.
- No endpoint currently creates an Encounter, uploads a visit PDF, creates a prescription, creates a Lab Order, or uploads a lab result. Those steps are documented as gaps, not as working workflows.
- The seeded demo lab order is already released, so the doctor release action needs separately prepared data to demonstrate.
