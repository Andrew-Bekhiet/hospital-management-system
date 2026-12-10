const jsonError = {
  description: "Error response",
  content: {
    "application/json": {
      schema: { $ref: "#/components/schemas/ErrorResponse" },
    },
  },
};

export const queuePaths = {
  "/appointments/{id}/check-in": {
    post: {
      tags: ["Queue"],
      summary: "Check in an appointment and assign a queue number",
      parameters: [
        { name: "id", in: "path", required: true, schema: { type: "integer" } },
      ],
      responses: {
        201: {
          description: "Queue entry created",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/QueueEntry" },
            },
          },
        },
        409: jsonError,
      },
    },
  },
  "/queue/check-in": {
    post: {
      tags: ["Queue"],
      summary: "Check in an appointment or walk-in patient",
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              properties: {
                appointment_id: { type: "integer" },
                patient_id: { type: "integer" },
                doctor_id: { type: "integer" },
              },
            },
          },
        },
      },
      responses: {
        201: {
          description: "Queue entry created",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/QueueEntry" },
            },
          },
        },
        409: jsonError,
      },
    },
  },
  "/patients/me/queue-ticket": {
    get: {
      tags: ["Queue"],
      summary:
        "Get the authenticated patient's active queue ticket and position",
      responses: {
        200: {
          description: "Active queue ticket",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/QueueTicket" },
            },
          },
        },
        204: { description: "No active queue ticket today" },
      },
    },
  },
  "/queue": {
    get: {
      tags: ["Queue"],
      summary: "List queue entries (staff see all; patients see own position)",
      parameters: [
        {
          name: "date",
          in: "query",
          schema: { type: "string", format: "date" },
        },
        { name: "doctor_id", in: "query", schema: { type: "integer" } },
        { name: "patient_id", in: "query", schema: { type: "integer" } },
        { name: "status", in: "query", schema: { type: "string" } },
      ],
      responses: {
        200: {
          description: "Queue listing",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/QueueListResponse" },
            },
          },
        },
      },
    },
  },
  "/queue/{id}/status": {
    patch: {
      tags: ["Queue"],
      summary: "Update queue entry status",
      parameters: [
        { name: "id", in: "path", required: true, schema: { type: "integer" } },
      ],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: ["status"],
              properties: {
                status: {
                  type: "string",
                  enum: [
                    "waiting",
                    "called",
                    "completed",
                    "skipped",
                    "cancelled",
                  ],
                },
              },
            },
          },
        },
      },
      responses: {
        200: {
          description: "Updated queue entry",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/QueueEntry" },
            },
          },
        },
        409: jsonError,
      },
    },
  },
};
