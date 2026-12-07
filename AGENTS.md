# Hospital Management System

Student project, demo on Monday 14 December 2026. Three clients of one backend:

- `mobile/`: Flutter patient app (Provider, dio + retrofit, freezed, go_router, flutter_secure_storage).
- `website/`: staff website, plain HTML/CSS/JavaScript ES modules. No framework, no bundler.
- `backend/`: REST API under `/api/v1/`; framework chosen on day 1 (see `backend/README.md`).
- `documentation/`: API contract, permission matrix, diagrams, report.

Work is tracked in Linear (team `HOS`). Before starting an issue, use the `pick-up-issue` skill.

## Rules that the code cannot state

- The backend is the single source of truth. Clients never talk to the database and never enforce a business rule (double booking, permissions) on their own; they display what the API decides.
- Every request goes through the one shared client: `website/js/api.js` or the Flutter networking layer in `mobile/lib/core/`. A page that calls `fetch` directly is a bug.
- Names follow `documentation/api-contract.md` (written in Linear issue HOS-26 on day 1) exactly, `snake_case` in JSON. Agree on a field name there before using it in two places.
- Frontends build against mock JSON first (`website/mock/`, Flutter fakes) and swap to the real endpoint when it exists.
- Patient data is fictional, always. Health data is sensitive under Egypt's Law 151/2020.
- Medical records are a visit date, a doctor and an uploaded PDF. Pharmacy, billing and nurse vitals are out of scope.

## Standards

Read the standard for the stack you are touching before writing code in it:

- Any language: `documentation/standards/clean-code.md`
- Flutter: `documentation/standards/flutter.md`
- Website: `documentation/standards/website.md`

## Checks (CI runs the same ones)

- Flutter, from `mobile/`: `dart run build_runner build` (then commit any changed `.g.dart` / `.freezed.dart`), `dart format --set-exit-if-changed .`, `dart analyze --fatal-infos`, `flutter test`
- Website, from `website/`: `npm ci`, then `npm run lint`

Done means these pass, the change was seen working in the app or browser, and the PR links its Linear issue.
