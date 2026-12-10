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

## API contract

[`documentation/api-contract.md`](../documentation/api-contract.md) is generated from the OpenAPI document. Do not edit it by hand: run `npm run docs:api` after changing a route, schema, permission, or example. `npm test` fails when the document, the Express routes, the database seed grants, or `documentation/database/erd.md` section 6.4 drift apart. The same contract is served by Swagger UI and `/api/openapi.json`.

## Authentication (until HOS-12 lands)

Production verifies Firebase ID tokens via Firebase Admin SDK (`AUTH_MODE=firebase`).
In local development (`AUTH_MODE=dev`), pass `Authorization: Bearer dev:<firebase_uid>` (for example `dev:demo-patient-mariam`, `dev:demo-doctor-hana`, `dev:demo-reception-nour`); the backend still loads the user's role and permissions directly from PostgreSQL and never trusts client-supplied roles.
