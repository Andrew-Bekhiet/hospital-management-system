const jsonError = {
  description: "Error response",
  content: {
    "application/json": {
      schema: { $ref: "#/components/schemas/ErrorResponse" },
    },
  },
};

export const patientPaths = {
  "/patients/register": {
    post: {
      tags: ["Patients"],
      summary:
        "Self-register patient profile for an authenticated Firebase user",
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: { $ref: "#/components/schemas/PatientInput" },
          },
        },
      },
      responses: {
        201: {
          description: "Registered patient profile",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/PatientProfile" },
            },
          },
        },
        409: jsonError,
      },
    },
  },
  "/patients/me": {
    get: {
      tags: ["Patients"],
      summary: "Get the authenticated patient's personal profile",
      responses: {
        200: {
          description: "Personal profile",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/PatientProfile" },
            },
          },
        },
      },
    },
    patch: {
      tags: ["Patients"],
      summary: "Update the authenticated patient's personal profile",
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: { $ref: "#/components/schemas/PatientInput" },
          },
        },
      },
      responses: {
        200: {
          description: "Updated profile",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/PatientProfile" },
            },
          },
        },
      },
    },
  },
  "/patients": {
    get: {
      tags: ["Patients"],
      summary:
        "Search patients by patient ID, name, or phone number (staff only)",
      parameters: [
        { name: "q", in: "query", schema: { type: "string" } },
        {
          name: "gender",
          in: "query",
          schema: {
            type: "string",
            enum: ["female", "male", "other", "unknown"],
          },
        },
      ],
      responses: {
        200: {
          description: "Matching patient personal profiles",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/PatientListResponse" },
            },
          },
        },
      },
    },
    post: {
      tags: ["Patients"],
      summary:
        "Register a walk-in patient and assign a unique patient ID (receptionist/admin)",
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: { $ref: "#/components/schemas/PatientInput" },
          },
        },
      },
      responses: {
        201: {
          description: "Walk-in patient created",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/PatientProfile" },
            },
          },
        },
        409: jsonError,
      },
    },
  },
  "/patients/{id}": {
    get: {
      tags: ["Patients"],
      summary:
        "Get a patient's personal information (own profile for patient, or staff)",
      parameters: [
        { name: "id", in: "path", required: true, schema: { type: "integer" } },
      ],
      responses: {
        200: {
          description: "Personal information",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/PatientProfile" },
            },
          },
        },
        403: jsonError,
        404: jsonError,
      },
    },
  },
  "/patients/{id}/medical": {
    get: {
      tags: ["Patients"],
      summary:
        "Get a patient's medical summary (doctor or owning patient only)",
      parameters: [
        { name: "id", in: "path", required: true, schema: { type: "integer" } },
      ],
      responses: {
        200: {
          description:
            "Medical summary (encounters, prescriptions, lab orders)",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/MedicalSummary" },
            },
          },
        },
        403: jsonError,
        404: jsonError,
      },
    },
  },
};
