const jsonError = {
  description: "Error response",
  content: {
    "application/json": {
      schema: { $ref: "#/components/schemas/ErrorResponse" },
    },
  },
};

export const departmentPaths = {
  "/departments": {
    get: {
      tags: ["Departments"],
      summary: "List hospital departments",
      parameters: [
        { name: "include_inactive", in: "query", schema: { type: "boolean" } },
      ],
      responses: {
        200: {
          description: "Department list",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/DepartmentListResponse" },
            },
          },
        },
      },
    },
    post: {
      tags: ["Departments"],
      summary: "Create a department (administrator only)",
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: ["code", "name"],
              properties: {
                code: { type: "string" },
                name: { type: "string" },
                description: { type: "string" },
                phone: { type: "string" },
              },
            },
          },
        },
      },
      responses: {
        201: {
          description: "Department created",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/Department" },
            },
          },
        },
        409: jsonError,
      },
    },
  },
  "/departments/{id}": {
    get: {
      tags: ["Departments"],
      summary: "Get a department by ID",
      parameters: [
        { name: "id", in: "path", required: true, schema: { type: "integer" } },
      ],
      responses: {
        200: {
          description: "Department",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/Department" },
            },
          },
        },
        404: jsonError,
      },
    },
    patch: {
      tags: ["Departments"],
      summary: "Update or deactivate a department (administrator only)",
      parameters: [
        { name: "id", in: "path", required: true, schema: { type: "integer" } },
      ],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              properties: {
                name: { type: "string" },
                description: { type: "string" },
                phone: { type: "string" },
                is_active: { type: "boolean" },
              },
            },
          },
        },
      },
      responses: {
        200: {
          description: "Updated department",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/Department" },
            },
          },
        },
        404: jsonError,
        409: jsonError,
      },
    },
  },
};

export const doctorPaths = {
  "/doctors": {
    get: {
      tags: ["Doctors"],
      summary: "List doctors with department and working schedules",
      parameters: [
        { name: "department_id", in: "query", schema: { type: "integer" } },
        { name: "specialty", in: "query", schema: { type: "string" } },
        {
          name: "gender",
          in: "query",
          schema: {
            type: "string",
            enum: ["female", "male", "other", "unknown"],
          },
        },
        { name: "q", in: "query", schema: { type: "string" } },
      ],
      responses: {
        200: {
          description: "Doctor list with schedules",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/DoctorListResponse" },
            },
          },
        },
      },
    },
  },
  "/doctors/{id}": {
    get: {
      tags: ["Doctors"],
      summary: "Get doctor profile, department, and working schedule",
      parameters: [
        { name: "id", in: "path", required: true, schema: { type: "integer" } },
      ],
      responses: {
        200: {
          description: "Doctor details",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/DoctorProfile" },
            },
          },
        },
        404: jsonError,
      },
    },
  },
  "/doctors/{id}/schedule": {
    get: {
      tags: ["Doctors"],
      summary: "Get a doctor's working days, hours, and appointment duration",
      parameters: [
        { name: "id", in: "path", required: true, schema: { type: "integer" } },
      ],
      responses: {
        200: {
          description: "Doctor weekly schedule",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/DoctorSchedule" },
            },
          },
        },
        404: jsonError,
      },
    },
  },
  "/doctors/{id}/schedules": {
    post: {
      tags: ["Doctors"],
      summary:
        "Add a working schedule window for a doctor (administrator only)",
      parameters: [
        { name: "id", in: "path", required: true, schema: { type: "integer" } },
      ],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: [
                "day_of_week",
                "start_time",
                "end_time",
                "slot_minutes",
              ],
              properties: {
                day_of_week: { type: "integer", minimum: 1, maximum: 7 },
                start_time: { type: "string", example: "09:00" },
                end_time: { type: "string", example: "13:00" },
                slot_minutes: { type: "integer", minimum: 5, maximum: 240 },
                valid_from: { type: "string", format: "date" },
                valid_to: { type: "string", format: "date", nullable: true },
              },
            },
          },
        },
      },
      responses: {
        201: {
          description: "Schedule created",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/Schedule" },
            },
          },
        },
        409: jsonError,
      },
    },
  },
  "/doctors/{id}/schedules/{scheduleId}": {
    delete: {
      tags: ["Doctors"],
      summary: "Deactivate a doctor schedule window (administrator only)",
      parameters: [
        { name: "id", in: "path", required: true, schema: { type: "integer" } },
        {
          name: "scheduleId",
          in: "path",
          required: true,
          schema: { type: "integer" },
        },
      ],
      responses: { 204: { description: "Deactivated" }, 404: jsonError },
    },
  },
};
