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
