const jsonError = {
  description: "Error response",
  content: {
    "application/json": {
      schema: { $ref: "#/components/schemas/ErrorResponse" },
    },
  },
};

export const appointmentPaths = {
  "/doctors/{doctorId}/slots": {
    get: {
      tags: ["Appointments"],
      summary: "Get available appointment slots for a doctor on a date",
      parameters: [
        {
          name: "doctorId",
          in: "path",
          required: true,
          schema: { type: "integer" },
        },
        {
          name: "date",
          in: "query",
          required: false,
          schema: { type: "string", format: "date" },
        },
      ],
      responses: {
        200: {
          description: "Available slots",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/SlotsResponse" },
            },
          },
        },
        404: jsonError,
      },
    },
  },
  "/patients/me/appointments/upcoming": {
    get: {
      tags: ["Appointments"],
      summary: "List upcoming appointments for the authenticated patient",
      responses: {
        200: {
          description: "Upcoming appointments",
          content: {
            "application/json": {
              schema: {
                type: "array",
                items: { $ref: "#/components/schemas/Appointment" },
              },
            },
          },
        },
      },
    },
  },
  "/appointments": {
    get: {
      tags: ["Appointments"],
      summary: "List daily or weekly appointment schedule",
      parameters: [
        {
          name: "view",
          in: "query",
          schema: {
            type: "string",
            enum: ["daily", "weekly"],
            default: "daily",
          },
        },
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
          description: "Schedule appointments",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/AppointmentSchedule" },
            },
          },
        },
      },
    },
    post: {
      tags: ["Appointments"],
      summary: "Book an appointment without double booking",
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: ["doctor_id", "starts_at"],
              properties: {
                doctor_id: { type: "integer" },
                patient_id: { type: "integer" },
                starts_at: { type: "string", format: "date-time" },
                reason: { type: "string" },
              },
            },
          },
        },
      },
      responses: {
        201: {
          description: "Booked appointment",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/Appointment" },
            },
          },
        },
        409: jsonError,
        422: jsonError,
      },
    },
  },
  "/appointments/{id}/reschedule": {
    patch: {
      tags: ["Appointments"],
      summary: "Reschedule an appointment",
      parameters: [
        { name: "id", in: "path", required: true, schema: { type: "integer" } },
      ],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: ["starts_at"],
              properties: {
                starts_at: { type: "string", format: "date-time" },
              },
            },
          },
        },
      },
      responses: {
        200: {
          description: "Rescheduled appointment",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/Appointment" },
            },
          },
        },
        409: jsonError,
      },
    },
  },
  "/appointments/{id}/status": {
    patch: {
      tags: ["Appointments"],
      summary: "Transition appointment status",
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
                  enum: ["in_progress", "completed", "cancelled", "no_show"],
                },
              },
            },
          },
        },
      },
      responses: {
        200: {
          description: "Updated appointment",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/Appointment" },
            },
          },
        },
        409: jsonError,
      },
    },
  },
  "/appointments/{id}": {
    delete: {
      tags: ["Appointments"],
      summary: "Cancel an appointment",
      parameters: [
        { name: "id", in: "path", required: true, schema: { type: "integer" } },
      ],
      responses: { 204: { description: "Cancelled" }, 409: jsonError },
    },
  },
};
