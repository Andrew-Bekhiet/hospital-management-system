const jsonError = {
  description: "Error response",
  content: {
    "application/json": {
      schema: { $ref: "#/components/schemas/ErrorResponse" },
    },
  },
};

export const labStatisticsPaths = {
  "/lab-orders/{id}/release": {
    post: {
      tags: ["Laboratory"],
      summary: "Release a lab result to the patient",
      description:
        "The doctor who owns the encounter releases an uploaded result. Releasing sets lab_orders.status to released, stamps lab_results.released_at, and sends the patient a lab-result notification. Requires lab_results.release.",
      parameters: [
        { name: "id", in: "path", required: true, schema: { type: "integer" } },
      ],
      responses: {
        200: {
          description: "Result released",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/LabOrder" },
            },
          },
        },
        401: jsonError,
        403: jsonError,
        404: jsonError,
        409: jsonError,
      },
    },
  },
  "/admin/statistics": {
    get: {
      tags: ["Statistics"],
      summary: "Dashboard statistics (administrator only)",
      description:
        "Computes counts on demand from appointments and patients. Range defaults to the last 30 Cairo days, inclusive. Requires statistics.read.",
      parameters: [
        {
          name: "from",
          in: "query",
          schema: { type: "string", format: "date" },
          description: "First local date, YYYY-MM-DD.",
        },
        {
          name: "to",
          in: "query",
          schema: { type: "string", format: "date" },
          description: "Last local date, YYYY-MM-DD.",
        },
      ],
      responses: {
        200: {
          description: "Dashboard statistics",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/DashboardStatistics" },
            },
          },
        },
        400: jsonError,
        401: jsonError,
        403: jsonError,
      },
    },
  },
};
