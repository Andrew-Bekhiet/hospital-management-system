# Demo runbook

How to run the patient app against the real backend for the discussion on Monday 14 December 2026. All data is fictional.

## Before the demo

1. Start Docker. Then, from the repo root, run:

   ```bash
   scripts/demo-stack.sh --fresh
   ```

   `--fresh` drops the database and reseeds it, so nothing left over from rehearsals shows up. Without the flag, the script reuses the database as it is. Leave the script running; it is the API on `http://localhost:8000/api/v1`. Swagger is at `http://localhost:8000/api/docs`.
2. Optional: put a Gemini key in `backend/.env` as `GEMINI_API_KEY=...` before step 1. Without one, Lily answers every message with "Sorry, I cannot answer right now", plus the reception and emergency numbers.
3. Run the app:
   - Emulator: `cd mobile && flutter run`. The app already points at `10.0.2.2:8000`.
   - Phone on the same Wi-Fi: `flutter run --dart-define=API_BASE_URL=http://<laptop-ip>:8000/api/v1`.

## Accounts

In dev mode every account uses the password the script prints (`demo-pass-2026` unless `DEV_AUTH_PASSWORD` is set).

| Role | Email | Token for API calls |
| --- | --- | --- |
| Patient | `mariam@example.com` | `dev:demo-patient-mariam` |
| Receptionist | `nour.hassan@demo.hms` | `dev:demo-reception-nour` |
| Doctor | `hana.mostafa@demo.hms` | `dev:demo-doctor-hana` |

New patients can also register in the app.

## Timing on demo day

Mariam's seeded visit is with Dr. Hana Mostafa, Monday 14 December, 09:00–09:30. Home lists only visits that are still scheduled and have not ended, so this visit leaves Home at 09:30. A demo after that time should book a visit live (Browse → Departments → any clinic → Book). Booking live is part of the story anyway.

## Showing the queue

The staff website on `master` does not call the backend yet, so reception's side of the queue is driven through the API. The patient's Home card refreshes every 15 seconds, with no tap needed.

```bash
API=http://localhost:8000/api/v1
R='Authorization: Bearer dev:demo-reception-nour'
J='Content-Type: application/json'

# Someone else checks in first, then Mariam (walk-ins with Dr. Hana Mostafa)
curl -s -XPOST -H "$R" -H "$J" -d '{"patient_id":2,"doctor_id":1}' $API/queue/check-in
curl -s -XPOST -H "$R" -H "$J" -d '{"patient_id":1,"doctor_id":1}' $API/queue/check-in
# Mariam's card: #002, 2nd, ~30 min

# Reception calls and finishes the first patient (use the "id" each call returned)
curl -s -XPATCH -H "$R" -H "$J" -d '{"status":"called"}'    $API/queue/<first-id>/status
curl -s -XPATCH -H "$R" -H "$J" -d '{"status":"completed"}' $API/queue/<first-id>/status
# Mariam's card: Next

curl -s -XPATCH -H "$R" -H "$J" -d '{"status":"called"}'    $API/queue/<mariam-id>/status
# Mariam's card: Called, Now
```

Only the receptionist can change queue entries. A doctor token gets 403, as the permission matrix intends. To check in the seeded appointment instead of a walk-in, send `{"appointment_id": <id>}` to the same endpoint. That works only on the appointment's own date.

## What to show in the app

- Home: Lily banner, queue card, upcoming visit with Reschedule and Cancel.
- Health records: visits, prescriptions and lab tests from `GET /patients/{id}/medical`. The visit record and the CBC result open as PDFs.
- Browse: eight clinical departments, each with a doctor and bookable slots.
- Notifications: booking, reschedule, cancellation and lab-result events.
- Profile: gender, emergency contact, edit and save. More → Day/night mode.
