// Path documents for endpoints implemented on the still-open PR #14
// (notifications, lab release, statistics). They are part of the agreed
// HOS-26 contract and are marked x-status: in-review. Merge them with the
// feature path modules when that PR lands.

const json = (schema) => ({
  "application/json": { schema },
});

const success = (description, schema) => ({
  description,
  content: json(schema),
});

const idParameter = {
  name: "id",
  in: "path",
  required: true,
  schema: { type: "integer" },
};

export const reviewPaths = {
  "/notifications": {
    get: {
      tags: ["Notifications"],
      summary: "List the authenticated user's notifications",
      responses: {
        200: success("Notifications for the current user", {
          $ref: "#/components/schemas/NotificationList",
        }),
      },
    },
  },
  "/notifications/{id}/read": {
    patch: {
      tags: ["Notifications"],
      summary: "Mark one of the user's notifications as read",
      parameters: [idParameter],
      responses: {
        200: success("Updated notification", {
          $ref: "#/components/schemas/Notification",
        }),
      },
    },
  },
  "/lab-orders/{id}/release": {
    post: {
      tags: ["Laboratory"],
      summary: "Release a lab result to the patient",
      parameters: [idParameter],
      responses: {
        200: success("Result released", {
          $ref: "#/components/schemas/LabOrder",
        }),
      },
    },
  },
  "/admin/statistics": {
    get: {
      tags: ["Statistics"],
      summary: "Dashboard statistics",
      parameters: [
        {
          name: "from",
          in: "query",
          schema: { type: "string", format: "date" },
        },
        { name: "to", in: "query", schema: { type: "string", format: "date" } },
      ],
      responses: {
        200: success("Dashboard statistics", {
          $ref: "#/components/schemas/DashboardStatistics",
        }),
      },
    },
  },
};
