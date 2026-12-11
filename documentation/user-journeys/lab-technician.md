# Lab Technician journey

**Role:** Lab Technician · **API code:** `lab_technician` · **Client:** No lab pages on the staff website

The lab technician role exists in authentication, permissions, and the database schema, but the lab workflow does not exist in the API. This file therefore separates the **current state** from the **target journey**. Do not present the target journey as a working feature.

> The only laboratory endpoint in the API is `POST /lab-orders/{id}/release`, and it is doctor-only. There is no lab queue, no status update, and no result upload endpoint.

## At a glance

| Capability | Today | Status |
| --- | --- | --- |
| Sign in with a lab technician account | `POST /auth/login` | **Implemented** |
| Read patient demographics | `GET /patients`, `GET /patients/{id}` | **Implemented** |
| Read a patient medical summary | `GET /patients/{id}/medical` returns `403` | **Denied by design** |
| List Lab Orders | No endpoint | **Blocked** |
| Move a Lab Order to `in_progress` | No endpoint | **Blocked** |
| Upload a result PDF | No endpoint | **Blocked** |
| Move a Lab Order to `ready_for_review` | No endpoint | **Blocked** |
| Release a Released Result | `POST /lab-orders/{id}/release` is doctor-only; lab technician gets `403` | **Denied by design** |
| Lab website pages | None | **Blocked** |

## Current state

```mermaid
flowchart TD
  Start(["Lab technician signs in"]) --> Login["POST /auth/login"]
  Login --> Role{"Role is lab_technician?"}
  Role -->|"Yes"| Perms["Permissions include lab_orders.read, lab_orders.update_status, lab_results.read, lab_results.upload"]
  Perms --> Look["Look for a lab queue"]
  Look --> Missing["No lab queue, status, or upload endpoint"]
  Missing --> TryRelease["Try POST /lab-orders/id/release"]
  TryRelease --> Denied["403 - lab_results.release is doctor-only"]
  Denied --> End(["Journey stops"])

  classDef done fill:#d4edda,stroke:#1e7e34,color:#000;
  classDef gap fill:#f8d7da,stroke:#b02a37,color:#000;

  class Start,Login,Role,Perms,Denied done;
  class Look,Missing,TryRelease gap;
```

The mismatch is important: the seeded role grants `lab_orders.read`, `lab_orders.update_status`, `lab_results.read`, and `lab_results.upload`, but no route checks those permissions. The schema supports the statuses and result files, but the API does not expose them.

## Target journey — not implemented

This is the intended workflow once the lab endpoints exist. Red nodes are absent from both the API and the UI.

```mermaid
flowchart TD
  Start(["Lab technician signs in"]) --> Login["Login with lab_technician role"]
  Login --> Queue["Lab Order queue - pending and in_progress"]
  Queue --> Pick["Open a pending Lab Order"]
  Pick --> Progress["Mark the order in_progress"]
  Progress --> Upload["Upload the result PDF"]
  Upload --> Ready["Mark the order ready_for_review"]
  Ready --> Doctor["Doctor reviews the result"]
  Doctor --> Release["Doctor releases the Released Result"]
  Release --> Notify["Patient receives a notification"]
  Notify --> End(["Journey ends"])

  Ready --> Attempt["Lab technician tries to release"]
  Attempt --> Denied["403 - release is doctor-only"]

  classDef done fill:#d4edda,stroke:#1e7e34,color:#000;
  classDef gap fill:#f8d7da,stroke:#b02a37,color:#000;

  class Start,Login,Doctor,Release,Notify,Denied done;
  class Queue,Pick,Progress,Upload,Ready,Attempt gap;
```

### Intended status flow

```text
pending -> in_progress -> ready_for_review -> released
```

- The lab technician owns the first three states.
- Only the ordering doctor sets `released`.
- A Lab Order has at most one result file.
- The result file is uploaded before the order becomes `ready_for_review`.
- Release stamps `released_at` and notifies the patient.
- Releasing twice is refused.

These rules are visible in the schema and the release service, but only the final doctor step is implemented.

## Step-by-step target state

| # | Step | Needed capability | Current status |
| --- | --- | --- | --- |
| 1 | Sign in | Lab technician login | **Implemented** |
| 2 | Find work | List Lab Orders by status, date, doctor, or patient | **Blocked** |
| 3 | Start processing | Change `pending` to `in_progress` | **Blocked** |
| 4 | Attach the result | Upload one PDF and store its metadata | **Blocked** |
| 5 | Hand off for review | Change `in_progress` to `ready_for_review` | **Blocked** |
| 6 | Doctor review | Doctor reads the result in the medical summary | **Partial** — summary exists, no lab queue |
| 7 | Release | Doctor releases the result | **Implemented** |
| 8 | Notify the patient | `lab_result` notification | **Implemented** |

## Acceptance scenarios

### L-01 Lab technician signs in

**Status:** Implemented — API

- **Given** an active lab technician account
- **When** the user posts valid credentials to `POST /auth/login`
- **Then** the API returns `200` with role `lab_technician`
- **And** the permissions include `lab_orders.read`, `lab_orders.update_status`, `lab_results.read`, and `lab_results.upload`
- **And** the user does not receive `lab_results.release`, `doctors.read`, or `encounters.read`

### L-02 Lab technician can read demographics but not clinical records

**Status:** Implemented — permission boundary

- **Given** a lab technician token
- **When** the user calls `GET /patients` or `GET /patients/{id}`
- **Then** the API returns `200` because the role has `patients.read`
- **When** the user calls `GET /patients/{id}/medical`
- **Then** the API returns `403` because the role lacks `encounters.read`
- **When** the user calls `GET /doctors`
- **Then** the API returns `403` because the role lacks `doctors.read`

### L-03 Lab technician cannot release a result

**Status:** Implemented — permission boundary

- **Given** an existing Lab Order with an uploaded result
- **When** the lab technician calls `POST /lab-orders/{id}/release`
- **Then** the API returns `403`
- **And** the order remains unreleased and the patient is not notified
- **Given** the ordering doctor calls the same endpoint
- **Then** the release succeeds

### L-04 The lab workflow endpoints do not exist

**Status:** Blocked

- **Given** a lab technician who needs the pending work list
- **When** the user looks for a Lab Order list endpoint
- **Then** no endpoint exists in the contract
- **When** the user tries to change a Lab Order to `in_progress`
- **Then** no endpoint exists
- **When** the user tries to upload a result PDF
- **Then** no endpoint exists
- **When** the user tries to mark an order `ready_for_review`
- **Then** no endpoint exists
- **And** the role cannot perform its job through HMS today

### L-05 Target: the lab queue shows only work that needs processing

**Status:** Proposed — blocked until implemented

- **Given** Lab Orders in `pending`, `in_progress`, `ready_for_review`, and `released`
- **When** the lab technician opens the queue
- **Then** pending and in-progress orders are listed for the lab
- **And** released orders are not offered for processing
- **And** the list can be narrowed by status or date
- **And** an order that belongs to another lab's scope is not shown

### L-06 Target: status transitions are enforced

**Status:** Proposed — blocked until implemented

- **Given** a `pending` Lab Order
- **When** the lab technician starts it
- **Then** the order becomes `in_progress`
- **When** the technician marks it `ready_for_review` before uploading a result
- **Then** the request is rejected
- **When** the result is uploaded and the order is `in_progress`
- **Then** `ready_for_review` is accepted
- **When** the technician tries to set `released`
- **Then** the request is rejected with `403`
- **When** the order is `released`
- **Then** no further lab status change is allowed

### L-07 Target: result upload accepts one PDF per Lab Order

**Status:** Proposed — blocked until implemented

- **Given** an `in_progress` Lab Order with no result
- **When** the lab technician uploads a PDF
- **Then** the result metadata is stored with the uploader and timestamp
- **And** the file name and content type are recorded
- **When** a second result is uploaded for the same order
- **Then** the request is rejected or replaces the previous file according to the final contract
- **When** the file is not a permitted type
- **Then** the upload is rejected and the order stays `in_progress`

### L-08 Target: the doctor releases, the patient is notified

**Status:** Partially implemented — doctor release and notification exist

- **Given** a `ready_for_review` Lab Order with an uploaded result
- **When** the ordering doctor calls `POST /lab-orders/{id}/release`
- **Then** the order becomes `released` with a `released_at` timestamp
- **And** the patient receives a `lab_result` notification
- **And** the patient can see the released result metadata
- **When** the lab technician tries the same release
- **Then** the API returns `403`

### L-09 There is no lab UI to test

**Status:** Blocked — client gap

- **Given** the staff website
- **When** the lab technician looks for a lab queue, order detail, or upload page
- **Then** no lab page exists
- **And** the website has no API client
- **And** the journey cannot be demonstrated end to end

## Known gaps and assumptions

- The lab technician role is ahead of the implementation: permissions and schema exist, routes do not.
- The only lab route is the doctor release action.
- There is no lab queue, no status update, no upload, and no result download.
- The target endpoint names and validation rules are not ratified; the target scenarios describe required behavior, not an existing contract.
- The seed data already contains one released result for the demo patient. A lab demo needs a pending or in-progress Lab Order and an uploaded result prepared separately.
- This role cannot read the doctor directory or a patient's medical summary, so even a future lab queue will need a purpose-built read model rather than reusing the clinical summary.
