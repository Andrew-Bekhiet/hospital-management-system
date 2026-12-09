const jsonError = {
  description: "Error response",
  content: {
    "application/json": {
      schema: { $ref: "#/components/schemas/ErrorResponse" },
    },
  },
};

const employeeIdParameter = {
  name: "id",
  in: "path",
  required: true,
  schema: { type: "integer" },
  description: "users.id of the employee",
};

export const employeePaths = {
  "/admin/employees": {
    get: {
      tags: ["Employees"],
      summary: "List employee accounts (administrator only)",
      parameters: [
        {
          name: "role",
          in: "query",
          schema: {
            type: "string",
            enum: ["doctor", "receptionist", "administrator", "lab_technician"],
          },
        },
        { name: "is_active", in: "query", schema: { type: "boolean" } },
        { name: "q", in: "query", schema: { type: "string" } },
      ],
      responses: {
        200: {
          description: "Employee accounts",
          content: {
            "application/json": {
              schema: {
                $ref: "#/components/schemas/EmployeeListResponse",
              },
            },
          },
        },
        401: jsonError,
        403: jsonError,
      },
    },
    post: {
      tags: ["Employees"],
      summary: "Create an employee account (administrator only)",
      description:
        "Requires users.manage and staff.manage. Creates the Firebase account, the user, the staff profile, and (for doctors) the doctor profile.",
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: { $ref: "#/components/schemas/EmployeeCreateRequest" },
          },
        },
      },
      responses: {
        201: {
          description: "Employee created",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/Employee" },
            },
          },
        },
        400: jsonError,
        401: jsonError,
        403: jsonError,
        409: jsonError,
      },
    },
  },
  "/admin/employees/{id}": {
    patch: {
      tags: ["Employees"],
      summary:
        "Activate, deactivate or reassign an employee (administrator only)",
      description:
        "Requires users.manage and staff.manage. Deactivation blocks login immediately through users.is_active and disables the Firebase account. Administrators cannot deactivate themselves or change their own role.",
      parameters: [employeeIdParameter],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: { $ref: "#/components/schemas/EmployeeUpdateRequest" },
          },
        },
      },
      responses: {
        200: {
          description: "Employee updated",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/Employee" },
            },
          },
        },
        400: jsonError,
        401: jsonError,
        403: jsonError,
        404: jsonError,
        409: jsonError,
      },
    },
  },
};
