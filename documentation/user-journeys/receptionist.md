# Receptionist journey

**Role:** Receptionist · **API code:** `receptionist` · **Client:** Staff website, currently a static mock

The receptionist runs the front desk: finds or registers a patient, books and changes visits, performs Check-in, issues the Queue Number, and moves patients through the queue. Every write in this journey exists in the API. None of it is wired to the staff website yet.

> The website has no sign-up page. Staff accounts are created by an administrator through `POST /admin/employees`.

## At a glance

| Capability | API | Website today | Status |
| --- | --- | --- | --- |
| Staff sign-in | `POST /auth/login` | Login form is a demo | **API only** |
| Find a patient | `GET /patients?q=` | Static search box | **API only** |
| Register a walk-in | `POST /patients` | Static form | **API only** |
| Book for a patient | `POST /appointments` | Static booking sheet | **API only** |
| Reschedule or cancel | `PATCH` / `DELETE /appointments/{id}` | Static actions | **API only** |
| Check in an appointment | `POST /appointments/{id}/check-in` | Static queue board | **API only** |
| Check in a walk-in | `POST /queue/check-in` | Static queue board | **API only** |
| Read the queue | `GET /queue` | Static queue cards | **API only** |
| Call, skip, recall, complete | `PATCH /queue/{id}/status` | Static buttons | **API only** |
| Mark a no-show | `PATCH /appointments/{id}/status` | No control | **API only** |

## Main journey

Amber nodes are API-ready but not connected to the website. Green nodes are working API steps. There are no red nodes in this journey because the backend workflow is complete; the gap is the client.

```mermaid
flowchart TD
  Start(["Receptionist opens the staff website"]) --> Login["Sign in"]
  Login --> Desk["Front desk overview"]
  Desk --> Search{"Patient found?"}
  Search -->|"Yes"| Patient["Open patient record"]
  Search -->|"No"| WalkIn["Register walk-in patient"]
  WalkIn --> WalkAPI["POST /patients"]
  WalkAPI --> WalkOK{"Created?"}
  WalkOK -->|"No - 409 duplicate email or 400 invalid data"| Fix["Correct the details"]
  Fix --> WalkIn
  WalkOK -->|"Yes - 201 and patient number"| Patient

  Patient --> Action{"What does the patient need?"}
  Action -->|"New appointment"| Slots["Load doctor slots"]
  Slots --> Book["Book appointment"]
  Book --> BookAPI["POST /appointments with patient_id"]
  BookAPI --> BookOK{"Slot free?"}
  BookOK -->|"No - 409 double booking or 422 outside schedule"| SlotErr["Choose another slot"]
  SlotErr --> Slots
  BookOK -->|"Yes - 201"| Arrive["Patient arrives"]
  Action -->|"Existing appointment"| Arrive
  Action -->|"Reschedule or cancel"| Change["Change the existing visit"]
  Change --> ChangeAPI["PATCH reschedule or DELETE appointment"]
  ChangeAPI --> ChangeOK{"Accepted?"}
  ChangeOK -->|"No - 409 terminal or in progress"| ChangeErr["Explain why the change is blocked"]
  ChangeErr --> Desk
  ChangeOK -->|"Yes"| Desk

  Arrive --> Kind{"Appointment or walk-in?"}
  Kind -->|"Appointment"| CheckAPI["POST /appointments/id/check-in"]
  Kind -->|"Walk-in"| WalkCheck["POST /queue/check-in with patient_id and doctor_id"]
  CheckAPI --> CheckOK{"Check-in accepted?"}
  WalkCheck --> CheckOK
  CheckOK -->|"No - 409 already checked in or not scheduled"| CheckErr["Explain the current state"]
  CheckErr --> Desk
  CheckOK -->|"Yes - 201"| Queue["Queue Number assigned for that doctor and date"]

  Queue --> Board["Queue board"]
  Board --> Call["Call the next patient"]
  Call --> Seen{"Patient present?"}
  Seen -->|"Yes"| Complete["Complete the visit"]
  Complete --> ApptDone["Appointment becomes completed"]
  ApptDone --> End(["Journey ends"])
  Seen -->|"No, temporary"| Skip["Skip the entry"]
  Skip --> Recall["Recall the patient"]
  Recall --> Call
  Seen -->|"No, left"| NoShow["Mark the appointment no-show"]
  NoShow --> End

  classDef done fill:#d4edda,stroke:#1e7e34,color:#000;
  classDef partial fill:#fff3cd,stroke:#b8860b,color:#000;

  class Start,WalkAPI,BookAPI,CheckAPI,WalkCheck,Queue,ApptDone done;
  class Login,Desk,Search,Patient,WalkIn,Slots,Book,Action,Change,ChangeAPI,Arrive,Kind,Board,Call,Complete,NoShow,Skip,Recall partial;
```

## Step-by-step

| # | Step | API and rules | Website today | Status |
| --- | --- | --- | --- | --- |
| 1 | Sign in | `POST /auth/login`; a deactivated account gets `403` | Demo form only | **API only** |
| 2 | Find a patient | `GET /patients?q=` matches patient number, name, or phone; active patients only | Static search field | **API only** |
| 3 | Register a walk-in | `POST /patients`; email is required; allocates the next patient number | Static form | **API only** |
| 4 | Book | `POST /appointments`; receptionist must send `patient_id` | Static booking sheet | **API only** |
| 5 | Reschedule | `PATCH /appointments/{id}/reschedule`; same doctor, free slot | Static action | **API only** |
| 6 | Cancel | `DELETE /appointments/{id}`; frees the slot and cancels the linked queue entry | Static action | **API only** |
| 7 | Check in an appointment | `POST /appointments/{id}/check-in`; appointment must be `scheduled` | Static board | **API only** |
| 8 | Check in a walk-in | `POST /queue/check-in` with `patient_id` and `doctor_id` | Static board | **API only** |
| 9 | Read the queue | `GET /queue`; defaults to today in `Africa/Cairo`; filters by doctor, patient, status | Static cards | **API only** |
| 10 | Call, skip, recall, complete | `PATCH /queue/{id}/status`; allowed transitions below | Static buttons | **API only** |
| 11 | Mark a no-show | `PATCH /appointments/{id}/status` with `no_show`; cancels the queue entry | No control | **API only** |

### Check-in rules

- An appointment can be checked in only while its database status is `scheduled`. Already checked in, cancelled, completed, and no-show appointments return `409`.
- An appointment Check-in uses the appointment's local date for the queue, not the date the receptionist presses the button.
- A walk-in Check-in uses today's date in `Africa/Cairo`.
- The Queue Number is the next number for that **doctor and date**, not a hospital-wide number.
- The patient immediately sees the ticket in the app at Home and Appointments.

### Queue transitions

```text
waiting   -> called, skipped, cancelled
skipped   -> waiting, cancelled
called    -> completed, skipped
completed -> terminal
cancelled -> terminal
```

- Completing a queue entry also marks its linked appointment `completed`.
- Marking an appointment `no_show` sets its queue entry to `cancelled`.
- A terminal queue entry cannot be called again; the API returns `409`.

## Acceptance scenarios

### R-01 Receptionist signs in

**Status:** API only

- **Given** an active receptionist account
- **When** the receptionist posts valid credentials to `POST /auth/login`
- **Then** the API returns `200`, role `receptionist`, and permissions including `queue.manage` and `appointments.read_all`
- **And** the static website login form does not call this endpoint, so the browser journey is not executable yet

### R-02 Receptionist finds a patient

**Status:** API only

- **Given** a patient named Salma exists and is active
- **When** the receptionist calls `GET /patients?q=Salma`
- **Then** the API returns `200` with matching active patients
- **And** a patient token calling the same endpoint receives `403`
- **And** the static search box returns no real data because it is not wired

### R-03 Walk-in registration succeeds

**Status:** API only

- **Given** a walk-in patient has no app account and the email is unused
- **When** the receptionist posts the required details to `POST /patients`
- **Then** the API returns `201`, a patient number such as `P-1004`, and no Firebase login
- **And** the patient can be booked or checked in immediately
- **When** the email already belongs to a patient
- **Then** the API returns `409` and no duplicate profile is created
- **When** the email is missing
- **Then** the API returns `400`

### R-04 Receptionist books for a patient

**Status:** API only

- **Given** a registered patient and a free slot in an active doctor schedule
- **When** the receptionist posts `patient_id`, `doctor_id`, and `starts_at` to `POST /appointments`
- **Then** the API returns `201` with status `confirmed`
- **And** the booking belongs to the requested patient, not the receptionist
- **When** `patient_id` is omitted
- **Then** the API returns `400`
- **When** another user books the same slot first
- **Then** the API returns `409`
- **When** the requested time is outside the schedule
- **Then** the API returns `422`

### R-05 Appointment Check-in creates a Queue Number

**Status:** API only

- **Given** today's appointment has database status `scheduled` and no queue entry
- **When** the receptionist calls `POST /appointments/{id}/check-in`
- **Then** the API returns `201` with status `waiting` and the next Queue Number for that doctor and date
- **And** the patient's queue ticket becomes visible in the app
- **And** a second appointment for the same doctor and date gets the next number

### R-06 Check-in rejects invalid states

**Status:** API only

- **Given** the appointment is already checked in
- **When** the receptionist checks it in again
- **Then** the API returns `409` "Appointment is already checked in"
- **Given** the appointment is cancelled, completed, or no-show
- **Then** Check-in returns `409`
- **Given** the appointment id does not exist
- **Then** the API returns `404`
- **And** no second queue entry is created

### R-07 Walk-in Check-in succeeds

**Status:** API only

- **Given** an active patient and an active doctor
- **When** the receptionist posts `patient_id` and `doctor_id` to `POST /queue/check-in`
- **Then** the API returns `201` with `appointment_id: null`, today's queue date, and a Queue Number
- **When** either id is missing
- **Then** the API returns `400`
- **When** the patient or doctor is inactive or unknown
- **Then** the API returns `404`

### R-08 Queue transitions follow the state machine

**Status:** API only

- **Given** a `waiting` queue entry
- **When** the receptionist calls `PATCH /queue/{id}/status` with `called`
- **Then** the API returns `200`, position `0`, and a `called_at` timestamp
- **When** the patient is temporarily absent and the receptionist sends `skipped`
- **Then** the entry becomes `skipped`
- **When** the patient returns and the receptionist sends `waiting`
- **Then** the entry is back in the waiting list
- **When** the entry is `completed` and the receptionist tries `called`
- **Then** the API returns `409`
- **When** the body contains an unsupported status
- **Then** the API returns `400`

### R-09 Completing the queue completes the appointment

**Status:** API only

- **Given** a `called` queue entry linked to an appointment
- **When** the receptionist sets the queue entry to `completed`
- **Then** the API returns `200` with `completed_at`
- **And** the linked appointment becomes `completed`
- **And** the patient no longer has an active queue ticket

### R-10 No-show handling

**Status:** API only

- **Given** a confirmed appointment that is not in progress
- **When** the receptionist sets `PATCH /appointments/{id}/status` to `no_show`
- **Then** the API returns `200` with status `no_show`
- **And** the linked queue entry becomes `cancelled`
- **Given** the appointment is already `in_progress`
- **When** the receptionist tries `no_show`
- **Then** the API returns `409`

### R-11 Reschedule and cancellation respect terminal states

**Status:** API only

- **Given** a confirmed appointment and a free slot
- **When** the receptionist reschedules it
- **Then** the API returns `200` and the appointment keeps its id
- **When** the target slot is taken
- **Then** the API returns `409`
- **When** the appointment is completed, cancelled, or no-show
- **Then** reschedule returns `409`
- **When** the receptionist cancels a cancellable appointment
- **Then** the API returns `204`, the slot is freed, and any queue entry is cancelled

### R-12 Only the receptionist can check in and manage the queue

**Status:** Implemented — permission boundary

- **Given** a patient or doctor token
- **When** it calls an appointment Check-in endpoint or `PATCH /queue/{id}/status`
- **Then** the API returns `403`
- **Given** a receptionist token
- **Then** the same calls are authorized by `queue.manage`

### R-13 The staff website is still a mock

**Status:** Blocked — client gap

- **Given** the receptionist opens the dashboard, appointments, or booking page
- **When** they click Register Patient, Book Appointment, Check In, Call Next, or Skip
- **Then** no HTTP request is sent to `/api/v1`
- **And** the visible queue, patients, and slots are hard-coded demo data
- **And** the journey is only testable through the API until the website is wired

## Known gaps and assumptions

- The website has no API client, no session handling, and no real queue board.
- The website's patient and queue data are hard-coded; clicking the buttons does not mutate anything.
- Reception can act on any patient and any appointment; this is broader than the patient's own-scope permissions.
- A receptionist can cancel a waiting or skipped queue entry directly, but cancelling the appointment is the safer path because it also frees the slot.
- Appointment Check-in uses the appointment date, so checking in a future appointment creates a future-dated queue entry. The normal flow is to check in on the visit day.
