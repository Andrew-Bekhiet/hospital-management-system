import { statistics } from "../examples.js";

const implemented = { status: "implemented" };

export const statisticsOperations = {
  "GET /admin/statistics": {
    ...implemented,
    operationId: "getDashboardStatistics",
    auth: "permission",
    mode: "any",
    permissions: ["statistics.read"],
    scope: "All operational data",
    request: null,
    response: { status: 200, body: statistics },
    errors: [400],
    notes: [
      "`from` and `to` are inclusive `YYYY-MM-DD` dates. Both default to the last 30 days in `Africa/Cairo`.",
      "Counts are computed on demand from appointments, departments, and patients; there are no stored counters.",
    ],
  },
};
