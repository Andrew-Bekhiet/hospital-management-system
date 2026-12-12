# Balshafa staff website

Plain HTML, CSS and JavaScript, no build step. Three apps share one login page:
`reception/`, `doctor/` and `admin/`.

## Running it against the API

1. Start the backend (see `backend/README.md`). In `AUTH_MODE=dev` every demo
   account signs in with `DEV_AUTH_PASSWORD`.
2. Serve this folder, for example `python3 -m http.server 5500` from `website/`,
   and open `http://localhost:5500/login.html`.

The site calls `http://localhost:8000/api/v1` by default. To point it somewhere
else, set `localStorage.setItem("balshafa.apiBase", "https://host/api/v1")` in
the browser console, or define `window.BALSHAFA_API_BASE` before `store.js` loads.

Demo accounts (`database/seed/demo_data.sql`):

| Role          | Email                   | Lands on                 |
| ------------- | ----------------------- | ------------------------ |
| Receptionist  | `nour.hassan@demo.hms`  | `reception/dashboard.html` |
| Doctor        | `hana.mostafa@demo.hms` | `doctor/dashboard.html`    |
| Administrator | `dina.kamal@demo.hms`   | `admin/dashboard.html`     |

Patient and lab-technician accounts have no app here; the login page says so.

## How the data flows

`assets/js/store.js` is the only file that calls the network. It holds the
token (sessionStorage), sends `Authorization: Bearer` on every request, loads a
cache of the lists the signed-in role may read, maps contract fields and status
words to the shapes the pages render, writes through to `/api/v1`, and polls the
queue and this week's appointments every 20 seconds. Pages read through the
`Store` functions and redraw on `Store.onChange`.

## Gaps in the contract (integration guide, section 9)

These controls are hidden or disabled rather than left unable to save:

- Editing a patient from reception (no `PATCH /patients/{id}`).
- Saving a new visit (no encounter-create route).
- Booking requests on the reception dashboard (no resource).
- Booking-source donut and checked-in tile on the admin overview (no field).
- Room numbers, doctor on-break status, allergies, chronic conditions and
  national ID (not in the contract).
- Moving a doctor to another department (create doctors from Employees).

Doctor working hours are set from Departments & Doctors → Working Hours
(`POST` / `DELETE /doctors/{id}/schedules`). A new doctor has no hours, so
add them before booking.

Governorates and cities are a fixed list in `store.js`; the registration form
joins them into the single `address` string.
