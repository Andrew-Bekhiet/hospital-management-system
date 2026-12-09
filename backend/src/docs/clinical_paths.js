export const jsonError = {
  description: "Error response",
  content: {
    "application/json": {
      schema: { $ref: "#/components/schemas/ErrorResponse" },
    },
  },
};

export const pdfUpload = (properties) => ({
  required: true,
  content: {
    "multipart/form-data": {
      schema: {
        type: "object",
        required: ["file"],
        properties: {
          ...properties,
          file: { type: "string", format: "binary" },
        },
      },
    },
  },
});

export const clinicalPaths = {
  "/patients/me/encounters": {
    get: {
      tags: ["Clinical records"],
      summary: "List the authenticated patient's encounters",
      responses: {
        200: {
          description: "The patient's encounters",
          content: {
            "application/json": {
              schema: {
                type: "array",
                items: { $ref: "#/components/schemas/Encounter" },
              },
            },
          },
        },
      },
    },
  },
  "/encounters": {
    post: {
      tags: ["Clinical records"],
      summary: "Create an encounter and upload its PDF record (doctor only)",
      requestBody: pdfUpload({
        patient_id: { type: "integer" },
        visit_date: { type: "string", format: "date" },
        appointment_id: { type: "integer" },
      }),
      responses: {
        201: {
          description: "Encounter created",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/Encounter" },
            },
          },
        },
        400: jsonError,
        403: jsonError,
        413: jsonError,
      },
    },
  },
  "/encounters/{id}/record": {
    get: {
      tags: ["Clinical records"],
      summary: "Download an encounter PDF (doctor or owning patient)",
      parameters: [
        { name: "id", in: "path", required: true, schema: { type: "integer" } },
      ],
      responses: {
        200: {
          description: "PDF record",
          content: {
            "application/pdf": { schema: { type: "string", format: "binary" } },
          },
        },
        403: jsonError,
        404: jsonError,
      },
    },
  },
  "/encounters/{id}/prescriptions": {
    post: {
      tags: ["Clinical records"],
      summary: "Create a prescription with one or more medication items",
      parameters: [
        { name: "id", in: "path", required: true, schema: { type: "integer" } },
      ],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: { $ref: "#/components/schemas/PrescriptionInput" },
          },
        },
      },
      responses: {
        201: {
          description: "Prescription created",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/Prescription" },
            },
          },
        },
        403: jsonError,
        404: jsonError,
      },
    },
  },
  "/patients/me/prescriptions": {
    get: {
      tags: ["Clinical records"],
      summary: "List prescriptions for the authenticated patient",
      responses: {
        200: {
          description: "The patient's prescriptions",
          content: {
            "application/json": {
              schema: {
                type: "array",
                items: { $ref: "#/components/schemas/Prescription" },
              },
            },
          },
        },
      },
    },
  },
};
