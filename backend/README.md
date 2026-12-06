# Backend

The framework is chosen on day 1 (Linear issue "Choose backend framework and bootstrap the API").

Whatever the choice, the backend must:

- serve every endpoint under `/api/v1/` with the response format in `documentation/api-contract.md` (Linear issue HOS-26);
- publish Swagger/OpenAPI docs;
- read secrets from environment variables, with a committed `.env.example`;
- run its linter and tests in CI (add a job to `.github/workflows/ci.yml`).
