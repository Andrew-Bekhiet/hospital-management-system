# Administrator journey

**Role:** Administrator · **API code:** `administrator` · **Client:** No administrator pages on the staff website

The administrator manages staff accounts, departments, doctor schedules, and operational statistics. The APIs are implemented. The staff website has no administrator UI, and its current dashboard is a receptionist mock.

> The website has no sign-up. Administrators create staff accounts through `POST /admin/employees`.

## At a glance

| Capability | API | Admin UI | Status |
| --- | --- | --- | --- |
| Sign in | `POST /auth/login` | None | **API only** |
| Employee list and filters | `GET /admin/employees` | None | **API only** |
| Create employee | `POST /admin/employees` | None | **API only** |
| Activate, deactivate, or reassign a role | `PATCH /admin/employees/{id}` | None | **API only** |
| Departments | `GET` / `POST` / `PATCH /departments` | None | **API only** |
| Doctor schedules | `POST` / `DELETE /doctors/{id}/schedules` | None | **API only** |
| Statistics | `GET /admin/statistics` | Static receptionist dashboard only | **API only** |
| Clinical records | `GET /patients/{id}/medical` returns `403` | None | **Denied by design** |

## Main journey

Amber nodes are implemented APIs with no administrator UI. Green nodes are API steps that complete the administrative action.

```mermaid
flowchart TD
  Start(["Administrator signs in"]) --> Login["Login with administrator account"]
  Login --> Stats["Open statistics"]
  Stats --> Employees["Employee accounts"]
  Employees --> Action{"What to manage?"}

  Action -->|"Create employee"| Create["Create employee account"]
  Create --> CreateAPI["POST /admin/employees"]
  CreateAPI --> CreateOK{"Valid role, active department, unique email and license?"}
  CreateOK -->|"No - 400 or 409"| CreateErr["Correct the form and retry"]
  CreateErr --> Create
  CreateOK -->|"Yes - 201"| Employees

  Action -->|"Update employee"| Update["Activate, deactivate, or change role"]
  Update --> UpdateAPI["PATCH /admin/employees/id"]
  UpdateAPI --> Self{"Own account?"}
  Self -->|"Yes, deactivate or change own role"| SelfErr["400 - not allowed"]
  SelfErr --> Employees
  Self -->|"No"| UpdateOK["200 updated"]
  UpdateOK --> Employees

  Action -->|"Departments"| Depts["Create or update a department"]
  Depts --> DeptsAPI["POST or PATCH /departments"]
  DeptsAPI --> DeptsOK{"Code unique and payload valid?"}
  DeptsOK -->|"No - 400 or 409"| DeptsErr["Correct the department"]
  DeptsErr --> Depts
  DeptsOK -->|"Yes"| Employees

  Action -->|"Schedules"| Sched["Add or remove a doctor schedule window"]
  Sched --> SchedAPI["POST or DELETE /doctors/id/schedules"]
  SchedAPI --> SchedOK{"Overlaps an active window?"}
  SchedOK -->|"Yes - 409"| SchedErr["Choose another window"]
  SchedErr --> Sched
  SchedOK -->|"No"| Employees

  Employees --> End(["Journey ends"])

  classDef done fill:#d4edda,stroke:#1e7e34,color:#000;
  classDef partial fill:#fff3cd,stroke:#b8860b,color:#000;

  class CreateAPI,UpdateAPI,DeptsAPI,SchedAPI done;
  class Start,Login,Stats,Employees,Action,Create,Update,Depts,Sched partial;
```

## Step-by-step

| # | Step | API and rules | Status |
| --- | --- | --- | --- |
| 1 | Sign in | `POST /auth/login`; deactivated account gets `403` | **API only** |
| 2 | View statistics | `GET /admin/statistics`; default range is the last 30 Cairo days | **API only** |
| 3 | List employees | `GET /admin/employees`; filter by role, active state, and name/email | **API only** |
| 4 | Create an employee | `POST /admin/employees`; creates Firebase account, user, staff profile, and doctor profile for doctors | **API only** |
| 5 | Deactivate or reactivate | `PATCH /admin/employees/{id}` with `is_active`; deactivation blocks login and revokes tokens | **API only** |
| 6 | Change an employee role | `PATCH /admin/employees/{id}` with `role_code` | **API only** |
| 7 | Create or update a department | `POST` / `PATCH /departments`; code is immutable after creation | **API only** |
| 8 | Add a schedule window | `POST /doctors/{id}/schedules`; overlap is rejected | **API only** |
| 9 | Remove a schedule window | `DELETE /doctors/{id}/schedules/{scheduleId}`; deactivates the window without changing existing appointments | **API only** |

### Employee creation rules

- Roles: `doctor`, `receptionist`, `administrator`, `lab_technician`.
- Doctors require `specialty`; a doctor profile is created with the staff profile.
- `department_id` must reference an active department.
- Email must be unique. A duplicate returns `409`.
- A duplicate doctor license number returns `409`.
- A failed profile insert is rolled back, including the Firebase account.

### Employee update rules

- Only `is_active` and `role_code` are accepted.
- An administrator cannot deactivate their own account.
- An administrator cannot change their own role.
- Deactivating an employee blocks login immediately and revokes Firebase tokens.
- There is no separate delete endpoint; deactivation is the supported offboarding action.

### Statistics rules

- `from` and `to` are inclusive `YYYY-MM-DD` dates in `Africa/Cairo`.
- Both default to the last 30 days.
- Counts are computed on demand: appointments per day, appointments per department, no-shows, and patient count.
- Reversed or malformed ranges return `400`.
- Only administrators have `statistics.read`.

## Acceptance scenarios

### A-01 Administrator signs in

**Status:** API only

- **Given** an active administrator account
- **When** the user posts valid credentials to `POST /auth/login`
- **Then** the API returns `200`, role `administrator`, and permissions including `users.manage`, `staff.manage`, `departments.manage`, `schedules.manage`, and `statistics.read`
- **And** the account does not receive clinical read permissions
- **And** no administrator page exists on the website

### A-02 Administrator lists and filters employees

**Status:** API only

- **Given** the hospital has doctors, receptionists, administrators, and lab technicians
- **When** the administrator calls `GET /admin/employees`
- **Then** the API returns the employee accounts with role, active state, staff profile, and doctor profile where applicable
- **When** the administrator filters by `role=doctor` and `is_active=true`
- **Then** only active doctors are returned
- **When** a receptionist, doctor, or patient calls the endpoint
- **Then** the API returns `403`

### A-03 Administrator creates a doctor

**Status:** API only

- **Given** an active department and a unique email and license number
- **When** the administrator posts a doctor with `role_code: doctor`, `specialty`, `department_id`, and staff details
- **Then** the API returns `201`
- **And** a Firebase account, user, staff profile, and doctor profile are created
- **And** the staff number and doctor id are allocated
- **And** the new doctor can sign in with the doctor role

### A-04 Duplicate identity is rejected

**Status:** API only

- **Given** an email already belongs to an HMS user
- **When** the administrator creates another employee with that email
- **Then** the API returns `409`
- **And** no second Firebase account or staff profile remains
- **Given** a doctor license number is already in use
- **When** the administrator creates another doctor with it
- **Then** the API returns `409`

### A-05 Invalid department is rejected

**Status:** API only

- **Given** the department id does not exist or is inactive
- **When** the administrator creates an employee with that `department_id`
- **Then** the API returns `400`
- **And** the Firebase account is not created

### A-06 Deactivation and self-protection

**Status:** API only

- **Given** an active employee
- **When** the administrator sets `is_active: false`
- **Then** the API returns `200`
- **And** the employee's next login returns `403`
- **And** existing Firebase tokens are revoked
- **Given** the administrator tries to deactivate their own account
- **Then** the API returns `400`
- **Given** the administrator tries to change their own role
- **Then** the API returns `400`

### A-07 Non-administrators cannot administer

**Status:** Implemented — permission boundary

- **Given** a doctor, receptionist, patient, or lab technician token
- **When** it calls `GET` or `POST /admin/employees`
- **Then** the API returns `403`
- **When** it calls `GET /admin/statistics`
- **Then** the API returns `403`
- **When** it calls a department or schedule write endpoint
- **Then** the API returns `403`

### A-08 Statistics return the requested range

**Status:** API only

- **Given** appointments and patients exist in the selected range
- **When** the administrator calls `GET /admin/statistics` with no dates
- **Then** the API returns the last 30 Cairo days and counts per day, per department, no-shows, and patient count
- **When** the administrator supplies a valid `from` and `to`
- **Then** the response uses that inclusive range
- **When** `from` is after `to`, or a date is malformed
- **Then** the API returns `400`

### A-09 Department management

**Status:** API only

- **Given** an active department
- **When** the administrator creates a department with a new code
- **Then** the API returns `201` and stores the code in upper case
- **When** the same code is used again
- **Then** the API returns `409`
- **When** the administrator updates the name, description, phone, or active state
- **Then** the API returns `200`
- **And** the code is not changed by an update

### A-10 Doctor schedule management

**Status:** API only

- **Given** a doctor with no window on Friday
- **When** the administrator adds a Friday window
- **Then** the API returns `201` with the schedule id
- **When** the new window overlaps an active window for the same doctor
- **Then** the API returns `409`
- **When** the administrator removes a window
- **Then** the API returns `204`
- **And** existing appointments are not changed

### A-11 Administrator cannot read clinical records

**Status:** Implemented — permission boundary

- **Given** an administrator token
- **When** the user calls `GET /patients/{id}/medical`
- **Then** the API returns `403`
- **And** the administrator can still read the patient directory and appointments because those are separate permissions

### A-12 There is no administrator UI to test

**Status:** Blocked — client gap

- **Given** the staff website
- **When** the administrator looks for employee, department, schedule, or statistics pages
- **Then** no administrator page exists
- **And** the visible dashboard is the receptionist front-desk mock
- **And** the website has no API client or session handling
- **And** the journey is only testable through the API

## Known gaps and assumptions

- The website is a receptionist prototype, not an administrator console.
- There is no UI for employee creation, role changes, departments, schedules, or statistics.
- The administrator has no clinical read permission; this is intentional separation of duties.
- Employee updates are limited to active state and role. There is no endpoint for editing an employee's name, phone, or department in the current contract.
- Department codes are immutable after creation.
- Deleting an employee is not supported; deactivation is the offboarding path.
