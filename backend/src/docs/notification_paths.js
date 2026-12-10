const jsonError = {
  description: "Error response",
  content: {
    "application/json": {
      schema: { $ref: "#/components/schemas/ErrorResponse" },
    },
  },
};

export const notificationPaths = {
  "/notifications": {
    get: {
      tags: ["Notifications"],
      summary: "List the authenticated user's notifications",
      description:
        "Newest first. Users only ever see notifications addressed to their own account.",
      responses: {
        200: {
          description: "Notifications for the current user",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/NotificationList" },
            },
          },
        },
        401: jsonError,
        403: jsonError,
      },
    },
  },
  "/notifications/{id}/read": {
    patch: {
      tags: ["Notifications"],
      summary: "Mark one of the user's notifications as read",
      description:
        "Idempotent. Returns 404 when the notification does not exist or belongs to another user.",
      parameters: [
        {
          name: "id",
          in: "path",
          required: true,
          schema: { type: "integer" },
        },
      ],
      responses: {
        200: {
          description: "Updated notification",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/Notification" },
            },
          },
        },
        401: jsonError,
        403: jsonError,
        404: jsonError,
      },
    },
  },
};
