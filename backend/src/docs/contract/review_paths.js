// Path documents for endpoints implemented on the still-open PRs #13 (auth,
// employees) and #14 (notifications, lab release, statistics). They are part
// of the agreed HOS-26 contract and are marked x-status: in-review. Merge
// them with the feature path modules when those PRs land.

const json = (schema) => ({
  "application/json": { schema },
});

const success = (description, schema) => ({
  description,
  content: json(schema),
});

const gender = {
  type: "string",
  enum: ["female", "male", "other", "unknown"],
  nullable: true,
};

const emergencyContact = {
  type: "object",
  nullable: true,
  properties: {
    name: { type: "string" },
    relationship: { type: "string" },
    phone: { type: "string" },
  },
};

const patientFields = {
  name: { type: "string" },
  email: { type: "string", format: "email" },
  phone: { type: "string" },
  gender,
  date_of_birth: { type: "string", format: "date", nullable: true },
  address: { type: "string", nullable: true },
  emergency_contact: emergencyContact,
};

const registerRequest = {
  type: "object",
  required: ["name", "email", "phone", "password"],
  properties: {
    ...patientFields,
    password: { type: "string", minLength: 8, format: "password" },
  },
};

const employeeRole = {
  type: "string",
  enum: ["doctor", "receptionist", "administrator", "lab_technician"],
};

const employeeCreateRequest = {
  type: "object",
  required: ["name", "email", "phone", "password", "role_code"],
  properties: {
    ...patientFields,
    password: {
      type: "string",
      minLength: 8,
      format: "password",
      description: "Initial password for the Firebase account.",
    },
    role_code: employeeRole,
    department_id: { type: "integer", nullable: true },
    job_title: { type: "string", nullable: true },
    hired_on: { type: "string", format: "date", nullable: true },
    specialty: {
      type: "string",
      nullable: true,
      description: "Required when role_code is doctor.",
    },
    license_number: { type: "string", nullable: true },
  },
};

const employeeUpdateRequest = {
  type: "object",
  description: "Provide is_active, role_code, or both.",
  properties: {
    is_active: { type: "boolean" },
    role_code: employeeRole,
    specialty: { type: "string", nullable: true },
    license_number: { type: "string", nullable: true },
  },
};

const idParameter = {
  name: "id",
  in: "path",
  required: true,
  schema: { type: "integer" },
};

export const reviewPaths = {
  "/auth/register": {
    post: {
      tags: ["Auth"],
      security: [],
      summary: "Register a patient account",
      requestBody: { required: true, content: json(registerRequest) },
      responses: {
        201: success("Account created", {
          $ref: "#/components/schemas/AuthSession",
        }),
      },
    },
  },
  "/auth/login": {
    post: {
      tags: ["Auth"],
      security: [],
      summary: "Sign in with email and password",
      requestBody: {
        required: true,
        content: json({
          type: "object",
          required: ["email", "password"],
          properties: {
            email: { type: "string", format: "email" },
            password: { type: "string", format: "password" },
          },
        }),
      },
      responses: {
        200: success("Signed in", {
          $ref: "#/components/schemas/AuthSession",
        }),
      },
    },
  },
  "/auth/password-reset": {
    post: {
      tags: ["Auth"],
      security: [],
      summary: "Request a Firebase password-reset email",
      requestBody: {
        required: true,
        content: json({
          type: "object",
          required: ["email"],
          properties: { email: { type: "string", format: "email" } },
        }),
      },
      responses: {
        200: success("Reset request accepted", {
          $ref: "#/components/schemas/MessageResponse",
        }),
      },
    },
  },
  "/auth/logout": {
    post: {
      tags: ["Auth"],
      summary: "Sign out the current token session",
      responses: {
        200: success("Signed out", {
          $ref: "#/components/schemas/MessageResponse",
        }),
      },
    },
  },
  "/auth/me": {
    get: {
      tags: ["Auth"],
      summary: "Get the current user, role and permissions",
      responses: {
        200: success("Current user", {
          $ref: "#/components/schemas/CurrentUser",
        }),
      },
    },
  },
  "/admin/employees": {
    get: {
      tags: ["Employees"],
      summary: "List employee accounts",
      parameters: [
        { name: "role", in: "query", schema: employeeRole },
        { name: "is_active", in: "query", schema: { type: "boolean" } },
        { name: "q", in: "query", schema: { type: "string" } },
      ],
      responses: {
        200: success("Employee accounts", {
          $ref: "#/components/schemas/EmployeeListResponse",
        }),
      },
    },
    post: {
      tags: ["Employees"],
      summary: "Create an employee account",
      requestBody: { required: true, content: json(employeeCreateRequest) },
      responses: {
        201: success("Employee created", {
          $ref: "#/components/schemas/Employee",
        }),
      },
    },
  },
  "/admin/employees/{id}": {
    patch: {
      tags: ["Employees"],
      summary: "Activate, deactivate or reassign an employee",
      parameters: [idParameter],
      requestBody: { required: true, content: json(employeeUpdateRequest) },
      responses: {
        200: success("Employee updated", {
          $ref: "#/components/schemas/Employee",
        }),
      },
    },
  },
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
