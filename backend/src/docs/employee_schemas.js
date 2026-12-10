const employeeRole = {
  type: "string",
  enum: ["doctor", "receptionist", "administrator", "lab_technician"],
};

export const employeeSchemas = {
  EmployeeCreateRequest: {
    type: "object",
    required: ["name", "email", "phone", "password", "role_code"],
    properties: {
      name: { type: "string" },
      email: { type: "string", format: "email" },
      phone: { type: "string" },
      password: {
        type: "string",
        minLength: 8,
        format: "password",
        description: "Initial password for the Firebase account.",
      },
      role_code: employeeRole,
      gender: {
        type: "string",
        enum: ["female", "male", "other", "unknown"],
        nullable: true,
      },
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
  },
  EmployeeUpdateRequest: {
    type: "object",
    description:
      "Provide is_active, role_code, or both. Changing a role to doctor requires specialty when the employee has no doctor profile.",
    properties: {
      is_active: { type: "boolean" },
      role_code: employeeRole,
      specialty: { type: "string", nullable: true },
      license_number: { type: "string", nullable: true },
    },
  },
  EmployeeStaff: {
    type: "object",
    properties: {
      id: { type: "integer" },
      staff_number: { type: "string", example: "D-1007" },
      job_title: { type: "string", nullable: true },
      hired_on: { type: "string", format: "date", nullable: true },
      department: {
        type: "object",
        nullable: true,
        properties: {
          id: { type: "integer" },
          code: { type: "string" },
          name: { type: "string" },
        },
      },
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
      role: employeeRole,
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
};
