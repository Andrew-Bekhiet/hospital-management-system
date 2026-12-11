# Patient journey

**Role:** Patient · **API code:** `patient` · **Client:** Flutter app

Patients are the only role that self-registers. They create their own account in the app, browse the doctor directory, book and manage their own appointments, see their Queue Number after reception checks them in, and read their medical records and Released Results.

> The staff website has no sign-up. A patient account is created only through the app or `POST /auth/register`.

## At a glance

| Capability | Today | Status |
| --- | --- | --- |
| Self-registration and login | App and API | **Implemented** |
| Profile view and edit | App and API | **Implemented** |
| Browse departments, doctors, schedules | App and API | **Implemented** |
| Book, reschedule, cancel | App and API | **Implemented** |
| Check-in | Receptionist action only; the patient cannot check in | **By design** |
| Queue Number | App reads it; reception creates it | **Implemented** |
| Encounter and medical summary | API read exists; the app uses mock data | **API only** |
| Visit PDF download | No endpoint | **Blocked** |
| Released Result | Release and notification exist; the app shows mock lab data | **Partial** |
| Notifications | App lists them; mark-read is not wired | **Partial** |
| Lily assistant | API exists; the chat screen is empty | **API only** |

## Main journey

```mermaid
flowchart TD
  Start(["Patient opens the app"]) --> HasAccount{"Has an account?"}
  HasAccount -->|"No"| Register["Self-register with name, email, phone, password"]
  Register --> RegisterAPI["POST /auth/register"]
  RegisterAPI --> RegOK{"Account created?"}
  RegOK -->|"No - 409 duplicate email"| FixReg["Use another email or sign in"]
  FixReg --> Register
  RegOK -->|"Yes - 201"| Login["Sign in"]
  HasAccount -->|"Yes"| Login
  Login --> LoginAPI["POST /auth/login"]
  LoginAPI --> LoginOK{"Valid patient account?"}
  LoginOK -->|"No - 401 or 403"| LoginErr["Show invalid credentials or deactivated account"]
  LoginErr --> Login
  LoginOK -->|"Yes"| Home["Home: next visit and Queue Number card"]
  Home --> Browse["Browse departments and doctors"]
  Browse --> Doctor["Open doctor profile and working days"]
  Doctor --> Slots["Pick a date and a free slot"]
  Slots --> Book["Book appointment"]
  Book --> BookAPI["POST /appointments"]
  BookAPI --> BookOK{"Slot still free?"}
  BookOK -->|"No - 409 or 422"| SlotErr["Show conflict and reload slots"]
  SlotErr --> Slots
  BookOK -->|"Yes - 201 confirmed"| Upcoming["Upcoming visit in Appointments"]
  Upcoming --> Change{"Change the visit?"}
  Change -->|"Reschedule"| Move["Pick another free slot"]
  Move --> MoveAPI["PATCH /appointments/id/reschedule"]
  MoveAPI --> MoveOK{"Accepted?"}
  MoveOK -->|"No - 409 or 422"| MoveErr["Show conflict and reload slots"]
  MoveErr --> Move
  MoveOK -->|"Yes - 200"| Upcoming
  Change -->|"Cancel"| CancelAPI["DELETE /appointments/id"]
  CancelAPI --> CancelOK{"Accepted?"}
  CancelOK -->|"No - 409 terminal or in progress"| CancelErr["Explain why cancellation is blocked"]
  CancelErr --> Upcoming
  CancelOK -->|"Yes - 204"| Cancelled["Visit cancelled and slot freed"]
  Change -->|"Keep it"| Visit["Visit day"]
  Visit --> CheckIn["Receptionist performs Check-in"]
  CheckIn --> Queue["Queue Number appears in the app"]
  Queue --> Called["Doctor calls the patient"]
  Called --> Encounter["Doctor records the Encounter"]
  Encounter --> Record["Medical record: visit date, doctor, uploaded PDF"]
  Record --> Order["Lab Order and result"]
  Order --> Release["Doctor releases the Released Result"]
  Release --> Notify["Patient receives a notification"]
  Notify --> End(["Journey ends"])

  classDef done fill:#d4edda,stroke:#1e7e34,color:#000;
  classDef partial fill:#fff3cd,stroke:#b8860b,color:#000;
  classDef gap fill:#f8d7da,stroke:#b02a37,color:#000;

  class Start,Register,RegisterAPI,Login,LoginAPI,Home,Browse,Doctor,Slots,Book,BookAPI,Upcoming,Move,MoveAPI,CancelAPI,Queue,Notify done;
  class CheckIn,Record,Release,Called partial;
  class Encounter,Order gap;
```

## Step-by-step

| # | Step | API | Current client | Status |
| --- | --- | --- | --- | --- |
| 1 | Self-register | `POST /auth/register` | Register page | **Implemented** |
| 2 | Sign in | `POST /auth/login` | Login page | **Implemented** |
| 3 | View or edit profile | `GET` / `PATCH /patients/me` | Profile and Edit Profile | **Implemented** |
| 4 | Browse departments and doctors | `GET /departments`, `/doctors`, `/doctors/{id}`, `/doctors/{id}/schedule` | Browse tab | **Implemented** |
| 5 | View free slots | `GET /doctors/{doctorId}/slots?date=YYYY-MM-DD` | Booking calendar | **Implemented** |
| 6 | Book an appointment | `POST /appointments` | Book Appointment | **Implemented** |
| 7 | See the upcoming visit | `GET /patients/me/appointments/upcoming` | Home and Appointments | **Implemented** |
| 8 | Reschedule | `PATCH /appointments/{id}/reschedule` | Reschedule screen | **Implemented** |
| 9 | Cancel | `DELETE /appointments/{id}` | Appointments card | **Implemented** |
| 10 | Check in | Receptionist calls `POST /appointments/{id}/check-in` | No patient action | **By design** |
| 11 | See the Queue Number | `GET /patients/me/queue-ticket` | Home and Appointments card | **Implemented** |
| 12 | Read the Encounter | `GET /patients/{id}/medical` for the patient's own id | Health records uses mock endpoints | **API only** |
| 13 | Open the visit PDF | No download endpoint | Mock PDF | **Blocked** |
| 14 | Read a Released Result | Same medical summary; only released results include a result object | Lab tests tab uses mock data | **Partial** |
| 15 | Read notifications | `GET /notifications`; `PATCH /notifications/{id}/read` | List only; no mark-read action | **Partial** |
| 16 | Chat with Lily | `POST /lily/chat` | Chat page is empty | **API only** |

### Notes on the steps

- **Self-registration** creates the Firebase account, the PostgreSQL user, and the patient profile in one call. The role is always `patient`; a role in the body is ignored.
- **Booking** ignores any `patient_id` supplied by a patient and books for the authenticated patient. The API owns the rules: the slot must be inside an active schedule and not already taken.
- **Check-in is not a patient action.** It assigns the Queue Number and is performed by reception. The patient only reads the resulting ticket.
- **Medical records** mean visit date, doctor, and uploaded PDF. The current medical summary returns `visit_date`, `doctor`, and `record_file_name`, but no endpoint returns the PDF bytes.
- **Released Results** are lab results that the owning doctor has released. A patient sees the result metadata only for released orders; unreleased orders show no result. There is no patient download endpoint yet.
- **Lily** uses the static hospital knowledge base and Gemini. It does not load clinical records or diagnose. The app's Chat page is still a blank placeholder.

## Acceptance scenarios

### P-01 Self-registration succeeds

**Status:** Implemented — App + API

- **Given** no HMS account exists for `new.patient@example.com`
- **When** the person registers in the app with a name, email, phone, and password
- **Then** the API returns `201` with an access token and a user whose role is `patient`
- **And** a patient profile and patient number such as `P-1004` are created
- **And** the app signs the patient in and the Home screen loads

### P-02 Self-registration rejects a duplicate email

**Status:** Implemented — App + API

- **Given** an account already exists for `mariam@example.com`
- **When** the person tries to register with that email
- **Then** the API returns `409` and the app stays on the registration form
- **And** no second user or patient profile is created
- **And** the app shows a clear "email already exists" message, not a generic failure

### P-03 Login handles bad and deactivated accounts

**Status:** Implemented — App + API

- **Given** the patient account is active
- **When** the patient signs in with the correct password
- **Then** the API returns `200` with a token and the patient permissions
- **When** the patient signs in with a wrong password
- **Then** the API returns `401`
- **When** an administrator has deactivated the account and the patient tries to sign in
- **Then** the API returns `403` and no token is issued

### P-04 The patient books a free slot

**Status:** Implemented — App + API

- **Given** a doctor has an active schedule and the chosen slot is free
- **When** the patient books that slot
- **Then** the API returns `201` with status `confirmed`
- **And** the visit appears in the patient's upcoming appointments
- **And** the slot disappears from the doctor's available slots
- **And** a booking notification is created for the patient

### P-05 Two patients cannot double-book one slot

**Status:** API only — no concurrent-booking UI

- **Given** two patients open the same free slot
- **When** both submit the booking at the same time
- **Then** exactly one request returns `201`
- **And** the other returns `409` with a "slot was just booked" message
- **And** only one appointment row exists for that doctor and time
- **And** the losing patient can reload the slots and choose another one

### P-06 Booking outside the schedule is rejected

**Status:** Implemented — API; app shows the error

- **Given** the doctor does not work at the requested time, or the time is in the past
- **When** the patient tries to book it
- **Then** the API returns `422` "Time is not an available slot"
- **And** no appointment is created
- **And** the booking screen keeps the patient on the same doctor

### P-07 Reschedule succeeds or reports the conflict

**Status:** Implemented — App + API

- **Given** the patient has a confirmed appointment and another slot is free for the same doctor
- **When** the patient reschedules to the free slot
- **Then** the API returns `200` and the appointment keeps its id
- **And** the old slot becomes bookable again
- **When** the patient reschedules to a slot another patient has just taken
- **Then** the API returns `409`
- **When** the appointment is already completed, cancelled, or no-show
- **Then** the API returns `409` and the app explains that the visit can no longer be moved

### P-08 Cancellation frees the slot

**Status:** Implemented — App + API

- **Given** the patient has a confirmed or checked-in appointment that is not in progress
- **When** the patient cancels it
- **Then** the API returns `204`
- **And** the appointment becomes `cancelled`
- **And** the doctor's slot is free again
- **And** any linked queue entry becomes `cancelled`
- **When** the visit is `completed`, `no_show`, or already in progress
- **Then** the API returns `409` and the cancellation is refused

### P-09 The patient sees the Queue Number but cannot check in

**Status:** Implemented — API + App read; Check-in is API only for reception

- **Given** reception has checked in the patient's appointment
- **When** the patient opens Home or Appointments
- **Then** the Queue Number, queue status, position, and estimated wait are visible
- **And** `GET /patients/me/queue-ticket` returns `200` with the ticket
- **Given** the patient has not been checked in
- **Then** the same endpoint returns `204` and the app shows no ticket
- **When** the patient calls `POST /appointments/{id}/check-in` directly
- **Then** the API returns `403` because the patient lacks `queue.manage`

### P-10 Medical records and Released Results respect visibility

**Status:** API only — the app's Health records screen uses mock data

- **Given** the patient has an Encounter with a visit date, a doctor, and an uploaded PDF name
- **And** one Lab Order is released and another is not
- **When** the patient reads their own medical summary
- **Then** the Encounter shows the visit date, doctor, and `record_file_name`
- **And** the released Lab Order includes the result metadata
- **And** the unreleased Lab Order includes no result
- **When** the patient requests another patient's medical summary
- **Then** the API returns `403`
- **And** no PDF bytes are returned because the download endpoint does not exist

### P-11 Released Result notification reaches the patient

**Status:** Implemented — API; app lists notifications but does not mark them read

- **Given** the owning doctor releases a Lab Order with an uploaded result
- **When** the patient opens Notifications
- **Then** a `lab_result` notification titled "Lab result released" is present
- **And** it is the patient's own notification, not another user's
- **When** the patient marks it read through the API
- **Then** the API returns `200` and a second call is idempotent
- **And** the app currently has no control that calls the mark-read endpoint

### P-12 Lily answers through the API

**Status:** API only — the app's Chat page is empty

- **Given** a signed-in patient
- **When** the patient sends a non-emergency message to `POST /lily/chat`
- **Then** the API returns `200` with a reply and optional department suggestion
- **When** the message matches an emergency phrase
- **Then** the reply includes the hospital ER and ambulance contact guidance
- **And** no clinical records are loaded into the prompt
- **And** the maximum history is 12 turns and 1,000 characters per message
- **But** the Flutter Chat screen renders nothing, so the journey cannot be demonstrated in the app

## Known gaps and assumptions

- The patient app's Health records screen calls mock routes such as `/patients/me/encounters` and `/lab-orders/{id}/result`. Those endpoints are not in the backend contract.
- The medical summary endpoint exists, but the app does not use it and cannot download the visit PDF.
- The app's Chat page is an empty `Scaffold`; the Lily API exists but has no UI.
- The app lists notifications but has no mark-read action.
- Patients cannot Check in themselves; this is intentional. The Queue Number is created by reception.
- The seeded demo lab order for Mariam is already released, so a live release demo needs separate data.
