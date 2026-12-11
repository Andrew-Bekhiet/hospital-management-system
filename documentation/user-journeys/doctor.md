# Doctor journey

**Role:** Doctor · **API code:** `doctor` · **Client:** No doctor pages on the staff website

The doctor sees their own daily and weekly schedule, reads the patient's medical summary, starts and completes the visit, reviews uploaded lab results, and releases the final Released Result. The read and release parts work. The clinical write path does not.

> The staff website currently has only receptionist pages. A doctor cannot sign in to a working doctor UI; the API is the only usable surface.

## At a glance

| Capability | API | Doctor UI | Status |
| --- | --- | --- | --- |
| Sign in | `POST /auth/login` | None | **API only** |
| Daily and weekly schedule | `GET /appointments?view=daily\|weekly` | None | **API only** |
| Own queue | `GET /queue` | None | **API only** |
| Patient medical summary | `GET /patients/{id}/medical` | None | **API only** |
| Start and complete a visit | `PATCH /appointments/{id}/status` | None | **API only** |
| Record an Encounter | No endpoint | None | **Blocked** |
| Upload the visit PDF | No endpoint | None | **Blocked** |
| Create a prescription | No endpoint | None | **Blocked** |
| Create a Lab Order | No endpoint | None | **Blocked** |
| Release a Released Result | `POST /lab-orders/{id}/release` | None | **API only** |

## Main journey

Green nodes are implemented API steps. Amber nodes are API-only because no doctor UI exists. Red nodes are missing from the backend.

```mermaid
flowchart TD
  Start(["Doctor signs in"]) --> Login["Login with a doctor account"]
  Login --> Schedule["Daily or weekly schedule"]
  Schedule --> Queue["Own patient queue"]
  Queue --> Open["Open patient medical summary"]
  Open --> Checked{"Patient checked in?"}
  Checked -->|"No"| CannotStart["Cannot start the visit - 409"]
  CannotStart --> Queue
  Checked -->|"Yes"| StartVisit["Start visit - set in_progress"]
  StartVisit --> Encounter["Record the Encounter"]
  Encounter --> PDF["Upload the visit PDF"]
  PDF --> Rx["Create a prescription"]
  Rx --> Order["Create a Lab Order"]
  Order --> Complete["Complete the visit"]
  Complete --> OpenOrder["Open the Lab Order in the medical summary"]
  OpenOrder --> CanRelease{"Own order, result uploaded, not released?"}
  CanRelease -->|"No"| ReleaseBlocked["403 or 409 - cannot release"]
  ReleaseBlocked --> EndBlocked(["Release stops"])
  CanRelease -->|"Yes"| ReleaseAPI["POST /lab-orders/id/release"]
  ReleaseAPI --> Notify["Patient gets a Released Result notification"]
  Notify --> End(["Journey ends"])

  classDef done fill:#d4edda,stroke:#1e7e34,color:#000;
  classDef partial fill:#fff3cd,stroke:#b8860b,color:#000;
  classDef gap fill:#f8d7da,stroke:#b02a37,color:#000;

  class Schedule,Queue,Open,StartVisit,Complete,OpenOrder,ReleaseAPI,Notify done;
  class Start,Login,Checked,CanRelease partial;
  class Encounter,PDF,Rx,Order gap;
```

## Step-by-step

| # | Step | API and rules | Status |
| --- | --- | --- | --- |
| 1 | Sign in | `POST /auth/login`; deactivated account gets `403` | **API only** |
| 2 | See the schedule | `GET /appointments?view=daily` or `weekly`; a doctor token is scoped to its own appointments | **API only** |
| 3 | See the queue | `GET /queue`; a doctor token is scoped to its own doctor queue | **API only** |
| 4 | Read the patient summary | `GET /patients/{id}/medical`; doctors see the full summary, including unreleased lab results | **API only** |
| 5 | Start the visit | `PATCH /appointments/{id}/status` with `in_progress`; requires a checked-in queue entry | **API only** |
| 6 | Record the Encounter | No create endpoint; schema supports `visit_date`, `doctor`, and PDF metadata | **Blocked** |
| 7 | Upload the visit PDF | No upload or download endpoint | **Blocked** |
| 8 | Create a prescription | No create endpoint | **Blocked** |
| 9 | Create a Lab Order | No create endpoint | **Blocked** |
| 10 | Complete the visit | `PATCH /appointments/{id}/status` with `completed`; also completes the queue entry | **API only** |
| 11 | Review a result | Lab Orders and result metadata appear in the patient medical summary | **API only** |
| 12 | Release the result | `POST /lab-orders/{id}/release`; only the ordering doctor, only after an upload, only once | **API only** |

### Status rules

- `in_progress` requires the appointment to be checked in. Before Check-in, the API returns `409`.
- Setting `in_progress` also sets the linked queue entry to `called`.
- `completed` sets the linked queue entry to `completed`.
- `no_show` is allowed before the visit is in progress; it cancels the queue entry.
- `no_show` is refused once the appointment is `in_progress`.
- The doctor cannot cancel an appointment; cancellation belongs to the patient or reception.
- The doctor cannot call, skip, recall, or complete queue entries directly. Queue changes happen through appointment status or through reception.

### What "medical record" means here

An Encounter is the visit. Its patient-visible record is:

- **visit date** — `visit_date`
- **doctor** — the doctor's name
- **uploaded PDF** — `record_file_name` and the stored file metadata

The medical summary returns the first two and the PDF **name**, but there is no API to upload or download the PDF bytes.

## Acceptance scenarios

### D-01 Doctor signs in

**Status:** API only

- **Given** an active doctor account
- **When** the doctor posts valid credentials to `POST /auth/login`
- **Then** the API returns `200`, role `doctor`, and permissions including `appointments.update_status_own`, `encounters.read`, `lab_results.release`, and `assistant.use`
- **And** no doctor dashboard exists on the website, so the browser journey is not executable

### D-02 Doctor sees only their own schedule

**Status:** API only

- **Given** Dr. Hana has appointments today and another doctor also has appointments
- **When** Dr. Hana calls `GET /appointments?view=daily`
- **Then** the API returns only Dr. Hana's appointments
- **When** the same call uses `view=weekly`
- **Then** the response covers the doctor's week, not the whole hospital
- **And** a receptionist token calling the same endpoint sees the broader schedule

### D-03 Doctor sees only their own queue

**Status:** API only

- **Given** two doctors have waiting patients today
- **When** Dr. Hana calls `GET /queue`
- **Then** the API returns Dr. Hana's queue entries only
- **And** a doctor token calling `GET /patients/me/queue-ticket` receives `403` because a doctor has no patient profile

### D-04 Doctor sees the full medical summary

**Status:** API only

- **Given** a patient has an Encounter, a prescription, one released Lab Order, and one unreleased Lab Order
- **When** Dr. Hana calls `GET /patients/{id}/medical`
- **Then** the API returns the Encounter with `visit_date`, doctor, and `record_file_name`
- **And** both Lab Orders are listed
- **And** the unreleased order's result metadata is visible to the doctor
- **When** the patient reads the same summary
- **Then** the unreleased result is hidden
- **When** a receptionist or administrator tries to read it
- **Then** the API returns `403`

### D-05 The visit cannot start before Check-in

**Status:** API only

- **Given** an appointment with database status `scheduled` and no queue entry
- **When** the doctor sets `PATCH /appointments/{id}/status` to `in_progress`
- **Then** the API returns `409` "Appointment must be checked in before moving to in_progress"
- **And** the appointment and queue are unchanged

### D-06 The normal visit flow starts and completes

**Status:** API only

- **Given** reception has checked in the appointment and the queue entry is `waiting`
- **When** the doctor sets the appointment to `in_progress`
- **Then** the API returns `200` with status `in_progress`
- **And** the linked queue entry becomes `called`
- **When** the doctor sets the appointment to `completed`
- **Then** the API returns `200` with status `completed`
- **And** the queue entry becomes `completed`
- **And** the patient no longer has an active queue ticket

### D-07 Doctor cannot perform reception actions

**Status:** Implemented — permission boundary

- **Given** a doctor token
- **When** it calls `POST /appointments/{id}/check-in`
- **Then** the API returns `403`
- **When** it calls `PATCH /queue/{id}/status`
- **Then** the API returns `403`
- **And** the doctor cannot bypass Check-in by managing the queue directly

### D-08 Doctor releases their own uploaded result

**Status:** API only

- **Given** the doctor ordered the Lab Order
- **And** a result file has been uploaded
- **And** the order has not been released
- **When** the doctor calls `POST /lab-orders/{id}/release`
- **Then** the API returns `200` with status `released` and a `released_at` timestamp
- **And** the patient receives a `lab_result` notification titled "Lab result released"
- **And** the result becomes visible to the patient

### D-09 Release rejects unsafe cases

**Status:** API only

- **Given** a doctor who did not order the Lab Order
- **When** they try to release it
- **Then** the API returns `403`
- **Given** the result has already been released
- **Then** a second release returns `409`
- **Given** no result file has been uploaded
- **Then** release returns `409`
- **Given** the Lab Order id does not exist
- **Then** the API returns `404`

### D-10 No-show follows the clinical rules

**Status:** API only

- **Given** a confirmed appointment that is not in progress
- **When** the doctor marks it `no_show`
- **Then** the API returns `200` with status `no_show`
- **And** the linked queue entry becomes `cancelled`
- **Given** the appointment is already `in_progress`
- **When** the doctor tries `no_show`
- **Then** the API returns `409`

### D-11 Clinical writes are not available

**Status:** Blocked

- **Given** a doctor who wants to document the visit
- **When** they try to create an Encounter
- **Then** there is no endpoint to call
- **When** they try to upload the visit PDF
- **Then** there is no endpoint to call
- **When** they try to create a prescription
- **Then** there is no endpoint to call
- **When** they try to create a Lab Order
- **Then** there is no endpoint to call
- **And** the doctor cannot complete the clinical record through HMS today

## Known gaps and assumptions

- There is no doctor UI. The website's sidebar and pages are the receptionist prototype.
- The API has no create/update endpoints for Encounters, prescriptions, Lab Orders, or visit PDFs.
- The release endpoint can only act on an existing Lab Order that already has an uploaded result. The seeded demo order is already released, so a live release demo needs separately prepared data.
- The appointment status code does not force `in_progress` before `completed`; a confirmed or checked-in appointment can be completed directly. The documented journey is the intended sequence: Check-in, `in_progress`, `completed`.
- A doctor can read any patient's medical summary but can release only Lab Orders belonging to their own Encounter.
