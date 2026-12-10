import { notification } from "../examples.js";

const implemented = { status: "implemented" };

export const notificationOperations = {
  "GET /notifications": {
    ...implemented,
    operationId: "listNotifications",
    auth: "permission",
    mode: "any",
    permissions: ["notifications.read_own"],
    scope: "Own notifications",
    request: null,
    response: { status: 200, body: [notification] },
    errors: [],
    notes: [
      "Newest first. A bare array is returned, not an `{notifications}` wrapper.",
      "Every role can read only notifications addressed to its own account; there is no cross-user read.",
    ],
  },
  "PATCH /notifications/{id}/read": {
    ...implemented,
    operationId: "markNotificationRead",
    auth: "permission",
    mode: "any",
    permissions: ["notifications.read_own"],
    scope: "Own notifications",
    request: null,
    response: {
      status: 200,
      body: {
        ...notification,
        is_read: true,
        read_at: "2026-12-10T14:12:35.747Z",
      },
    },
    errors: [404],
    notes: [
      "Idempotent: marking an already-read notification returns 200 with the same body.",
      "A notification that belongs to another user returns 404, not 403.",
    ],
  },
};
