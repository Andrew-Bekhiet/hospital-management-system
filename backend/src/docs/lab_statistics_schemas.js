export const labSchemas = {
  LabOrder: {
    type: "object",
    properties: {
      id: { type: "integer", example: 1 },
      status: {
        type: "string",
        enum: ["pending", "in_progress", "ready_for_review", "released"],
      },
      ordered_at: { type: "string", format: "date-time" },
      released_at: { type: "string", format: "date-time", nullable: true },
      lab_test: {
        type: "object",
        properties: {
          code: { type: "string", example: "CBC" },
          name: { type: "string", example: "Complete Blood Count" },
        },
        required: ["code", "name"],
      },
      patient: {
        type: "object",
        properties: {
          id: { type: "integer" },
          name: { type: "string" },
        },
        required: ["id", "name"],
      },
    },
    required: [
      "id",
      "status",
      "ordered_at",
      "released_at",
      "lab_test",
      "patient",
    ],
  },
  StatisticsRange: {
    type: "object",
    properties: {
      from: { type: "string", format: "date" },
      to: { type: "string", format: "date" },
      timezone: { type: "string", example: "Africa/Cairo" },
    },
    required: ["from", "to", "timezone"],
  },
  AppointmentsPerDay: {
    type: "object",
    properties: {
      date: { type: "string", format: "date" },
      count: { type: "integer" },
    },
    required: ["date", "count"],
  },
  AppointmentsPerDepartment: {
    type: "object",
    properties: {
      department_id: { type: "integer" },
      department_code: { type: "string", example: "CARD" },
      department_name: { type: "string", example: "Cardiology" },
      count: { type: "integer" },
    },
    required: ["department_id", "department_code", "department_name", "count"],
  },
  DashboardStatistics: {
    type: "object",
    properties: {
      range: { $ref: "#/components/schemas/StatisticsRange" },
      appointments_per_day: {
        type: "array",
        items: { $ref: "#/components/schemas/AppointmentsPerDay" },
      },
      appointments_per_department: {
        type: "array",
        items: { $ref: "#/components/schemas/AppointmentsPerDepartment" },
      },
      no_shows: { type: "integer", example: 2 },
      patient_count: { type: "integer", example: 120 },
    },
    required: [
      "range",
      "appointments_per_day",
      "appointments_per_department",
      "no_shows",
      "patient_count",
    ],
  },
};
