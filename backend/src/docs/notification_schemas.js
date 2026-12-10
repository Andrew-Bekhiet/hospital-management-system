export const notificationSchemas = {
  Notification: {
    type: "object",
    properties: {
      id: { type: "integer", example: 12 },
      type: { type: "string", enum: ["booking", "lab_result"] },
      title: { type: "string", example: "Appointment booked" },
      body: {
        type: "string",
        example:
          "Your appointment with Dr. Hana Mostafa is booked for Monday, 14 December 2026 at 10:00.",
      },
      is_read: { type: "boolean" },
      read_at: { type: "string", format: "date-time", nullable: true },
      created_at: { type: "string", format: "date-time" },
    },
    required: ["id", "type", "title", "body", "is_read", "created_at"],
  },
  NotificationList: {
    type: "array",
    items: { $ref: "#/components/schemas/Notification" },
  },
};
