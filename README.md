# Hospital Management System

A Flutter app for patients and a website for hospital staff, sharing one backend. Course project, demo on 14 December 2026.

| Folder | What | Run it |
| --- | --- | --- |
| `mobile/` | Flutter patient app (Flutter 3.50.1 or newer) | `cd mobile && flutter pub get && flutter run` |
| `website/` | Staff website (HTML/CSS/JS) | `cd website && npm install && npm start`, then open http://localhost:5500 |
| `backend/` | REST API | framework chosen on day 1, see `backend/README.md` |
| `documentation/` | API contract, standards, diagrams, report | |

The app logs in through the backend, so start the backend first; the demo accounts are listed in `database/seed/demo_data.sql`, and in dev mode they all use the `DEV_AUTH_PASSWORD` set in `backend/.env`. By default it calls `http://10.0.2.2:8000/api/v1`, which is how the Android emulator reaches this machine. On any other device, add `--dart-define=API_BASE_URL=http://<this-machine-ip>:8000/api/v1` to the run command.

The website starts in mock mode (`website/js/config.js`), so it runs before the backend exists. Mock login works with any email and password.

## Demo data

Load the fictional demo dataset with one command. It creates the database when
missing, applies the schema when empty, and is safe to re-run:

```bash
./database/seed/load_demo.sh
```

The loader prints the demo accounts, appointment statuses, and the released lab
result. See [`database/README.md`](database/README.md) for the accounts and what
the dataset contains.

## Contributing

1. Take an issue in Linear (team `HOS`), move it to In Progress.
2. Branch with the name Linear suggests, so the PR links itself.
3. Follow `documentation/standards/` for the stack you touch; CI runs the same checks as `AGENTS.md` lists.
4. Open a PR, tick the acceptance criteria, move the issue to In Review.

AI coding agents read `AGENTS.md` and the skills in `.claude/skills/` (also linked at `.agents/skills/`).
