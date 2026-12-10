// Response schemas for the endpoints implemented on the still-open PRs #13
// (auth, employees) and #14 (notifications, lab release, statistics).
// They are part of the agreed HOS-26 contract and are marked x-status:
// in-review. Replace this module with the feature schema modules when those
// PRs merge.

const roleEnum = {
  type: "string",
  enum: [
    "patient",
    "doctor",
    "receptionist",
    "administrator",
    "lab_technician",
  ],
};

const departmentRef = {
  type: "object",
  properties: {
    id: { type: "integer" },
    code: { type: "string" },
    name: { type: "string" },
  },
};

export const reviewSchemas = {
  AuthUser: {
    type: "object",
    required: ["id", "name", "email", "role", "permissions"],
    properties: {
      id: { type: "integer" },
      name: { type: "string" },
      email: { type: "string", format: "email" },
      role: roleEnum,
      permissions: { type: "array", items: { type: "string" } },
    },
  },
  AuthSession: {
    type: "object",
    required: ["access_token", "token_type", "expires_in", "user"],
    properties: {
      access_token: {
        type: "string",
        description:
          "Firebase ID token. In dev mode this is a `dev:<firebase_uid>` token.",
      },
      token_type: { type: "string", example: "Bearer" },
      expires_in: { type: "integer", nullable: true },
      user: { $ref: "#/components/schemas/AuthUser" },
    },
  },
  CurrentUser: {
    type: "object",
    required: ["id", "name", "email", "role", "is_active", "permissions"],
    properties: {
      id: { type: "integer" },
      name: { type: "string" },
      email: { type: "string", format: "email" },
      phone: { type: "string", nullable: true },
      gender: { type: "string", nullable: true },
      role: roleEnum,
      is_active: { type: "boolean" },
      permissions: { type: "array", items: { type: "string" } },
      patient_id: { type: "integer", nullable: true },
      doctor_id: { type: "integer", nullable: true },
    },
  },
  MessageResponse: {
    type: "object",
    required: ["message"],
    properties: { message: { type: "string" } },
  },
  EmployeeStaff: {
    type: "object",
    properties: {
      id: { type: "integer" },
      staff_number: { type: "string", example: "D-1001" },
      job_title: { type: "string", nullable: true },
      hired_on: { type: "string", format: "date", nullable: true },
      department: { ...departmentRef, nullable: true },
    },
  },
  EmployeeDoctor: {
    type: "object",
    nullable: true,
    properties: {
      id: { type: "integer" },
      specialty: { type: "string" },
      license_number: { type: "string", nullable: true },
    },
  },
  Employee: {
    type: "object",
    properties: {
      id: { type: "integer" },
      name: { type: "string" },
      email: { type: "string", format: "email" },
      phone: { type: "string" },
      gender: { type: "string", nullable: true },
      role: roleEnum,
      is_active: { type: "boolean" },
      staff: { $ref: "#/components/schemas/EmployeeStaff" },
      doctor: { $ref: "#/components/schemas/EmployeeDoctor" },
    },
  },
  EmployeeListResponse: {
    type: "object",
    properties: {
      employees: {
        type: "array",
        items: { $ref: "#/components/schemas/Employee" },
      },
    },
  },
  Notification: {
    type: "object",
    required: ["id", "type", "title", "body", "is_read", "created_at"],
    properties: {
      id: { type: "integer" },
      type: { type: "string", enum: ["booking", "lab_result"] },
      title: { type: "string" },
      body: { type: "string" },
      is_read: { type: "boolean" },
      read_at: { type: "string", format: "date-time", nullable: true },
      created_at: { type: "string", format: "date-time" },
    },
  },
  NotificationList: {
    type: "array",
    items: { $ref: "#/components/schemas/Notification" },
  },
  LabOrder: {
    type: "object",
    required: [
      "id",
      "status",
      "ordered_at",
      "released_at",
      "lab_test",
      "patient",
    ],
    properties: {
      id: { type: "integer" },
      status: {
        type: "string",
        enum: ["pending", "in_progress", "ready_for_review", "released"],
      },
      ordered_at: { type: "string", format: "date-time" },
      released_at: { type: "string", format: "date-time", nullable: true },
      lab_test: {
        type: "object",
        required: ["code", "name"],
        properties: {
          code: { type: "string" },
          name: { type: "string" },
        },
      },
      patient: {
        type: "object",
        required: ["id", "name"],
        properties: {
          id: { type: "integer" },
          name: { type: "string" },
        },
      },
    },
  },
  StatisticsRange: {
    type: "object",
    required: ["from", "to", "timezone"],
    properties: {
      from: { type: "string", format: "date" },
      to: { type: "string", format: "date" },
      timezone: { type: "string", example: "Africa/Cairo" },
    },
  },
  AppointmentsPerDay: {
    type: "object",
    required: ["date", "count"],
    properties: {
      date: { type: "string", format: "date" },
      count: { type: "integer" },
    },
  },
  AppointmentsPerDepartment: {
    type: "object",
    required: ["department_id", "department_code", "department_name", "count"],
    properties: {
      department_id: { type: "integer" },
      department_code: { type: "string" },
      department_name: { type: "string" },
      count: { type: "integer" },
    },
  },
  DashboardStatistics: {
    type: "object",
    required: [
      "range",
      "appointments_per_day",
      "appointments_per_department",
      "no_shows",
      "patient_count",
    ],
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
      no_shows: { type: "integer" },
      patient_count: { type: "integer" },
    },
  },
};
