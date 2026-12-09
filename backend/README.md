# Backend API

Node.js + Express REST API for the Hospital Management System, serving endpoints under `/api/v1/` backed by PostgreSQL (`database/schema.sql`).

## Requirements

- Node.js 22+
- PostgreSQL 15+ with `btree_gist` (see `database/schema.sql` and `documentation/database/erd.md`)

## Setup

```bash
cd backend
cp .env.example .env
npm install
npm start
```

- API base URL: `http://localhost:8000/api/v1`
- Swagger UI: `http://localhost:8000/api/docs` (also `/api/v1/docs`)
- OpenAPI JSON: `http://localhost:8000/api/openapi.json`

## Checks

```bash
npm run lint
npm test
```

## Authentication (until HOS-12 lands)

Production verifies Firebase ID tokens via Firebase Admin SDK (`AUTH_MODE=firebase`).
In local development (`AUTH_MODE=dev`), pass `Authorization: Bearer dev:<firebase_uid>` (for example `dev:demo-patient-mariam`, `dev:demo-doctor-hana`, `dev:demo-reception-nour`); the backend still loads the user's role and permissions directly from PostgreSQL and never trusts client-supplied roles.

## Clinical records and laboratory

Encounter records and laboratory results are PDF files uploaded as `multipart/form-data`
using the `file` field. Files must be valid PDFs no larger than 10 MiB. The backend stores
the files in Firebase Storage and keeps their metadata in PostgreSQL.

The API can run without storage configured, but file upload/download endpoints return
`503` until storage is configured. Set `FIREBASE_STORAGE_BUCKET` in `.env` and provide Firebase Admin credentials using
`FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, and `FIREBASE_PRIVATE_KEY`, or use
Application Default Credentials. Do not commit credentials.

Doctors can create encounters and prescriptions, place lab orders, and release results
for review. Lab technicians advance orders through `pending`, `in_progress`, and
`ready_for_review`, uploading the PDF result before review. Only a doctor releases a
result; patients can access only their own records, prescriptions, and released results.
See Swagger UI at `/api/docs` for the endpoints and request schemas.
