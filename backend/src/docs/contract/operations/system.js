export const systemOperations = {
  "GET /health": {
    operationId: "getHealth",
    status: "implemented",
    auth: "public",
    permissions: [],
    scope: "Public",
    request: null,
    response: { status: 200, body: { status: "ok" } },
    errors: [],
  },
};
