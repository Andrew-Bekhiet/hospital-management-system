import { jsonError, pdfUpload } from "./clinical_paths.js";

export const laboratoryPaths = {
  "/lab-tests": {
    get: {
      tags: ["Laboratory"],
      summary: "List active lab tests in the orderable catalog",
      responses: {
        200: {
          description: "Active lab tests",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  lab_tests: {
                    type: "array",
                    items: { $ref: "#/components/schemas/LabTest" },
                  },
                },
              },
            },
          },
        },
      },
    },
  },
  "/encounters/{id}/lab-orders": {
    post: {
      tags: ["Laboratory"],
      summary: "Order a catalog test for an encounter (doctor only)",
      parameters: [
        { name: "id", in: "path", required: true, schema: { type: "integer" } },
      ],
      requestBody: {
        required: true,
        content: {
          "application/json": {
            schema: {
              type: "object",
              required: ["lab_test_id"],
              properties: { lab_test_id: { type: "integer" } },
            },
          },
        },
      },
      responses: {
        201: {
          description: "Lab order created with status pending",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/LabOrder" },
            },
          },
        },
        403: jsonError,
        404: jsonError,
      },
    },
  },
  "/lab-orders": {
    get: {
      tags: ["Laboratory"],
      summary:
        "List lab orders (lab technicians; doctors see their own orders)",
      parameters: [
        {
          name: "status",
          in: "query",
          schema: {
            type: "string",
            enum: ["pending", "in_progress", "ready_for_review", "released"],
          },
        },
      ],
      responses: {
        200: {
          description: "Lab order queue",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  lab_orders: {
                    type: "array",
                    items: { $ref: "#/components/schemas/LabOrder" },
                  },
                },
              },
            },
          },
        },
        403: jsonError,
      },
    },
  },
  "/lab-orders/{id}/status": {
    patch: {
      tags: ["Laboratory"],
      summary: "Advance a lab order through technician workflow statuses",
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
                  enum: ["in_progress", "ready_for_review"],
                },
              },
            },
          },
        },
      },
      responses: {
        200: { description: "Lab order status updated" },
        403: jsonError,
        404: jsonError,
        409: jsonError,
      },
    },
  },
  "/lab-orders/{id}/result": {
    get: {
      tags: ["Laboratory"],
      summary: "Download a lab result (patients only after release)",
      parameters: [
        { name: "id", in: "path", required: true, schema: { type: "integer" } },
      ],
      responses: {
        200: {
          description: "PDF lab result",
          content: {
            "application/pdf": { schema: { type: "string", format: "binary" } },
          },
        },
        403: jsonError,
        404: jsonError,
      },
    },
    post: {
      tags: ["Laboratory"],
      summary:
        "Upload a PDF result for an in-progress order (lab technician only)",
      parameters: [
        { name: "id", in: "path", required: true, schema: { type: "integer" } },
      ],
      requestBody: pdfUpload({}),
      responses: {
        201: { description: "Result uploaded; awaiting review" },
        400: jsonError,
        403: jsonError,
        404: jsonError,
        409: jsonError,
        413: jsonError,
      },
    },
  },
  "/lab-orders/{id}/release": {
    post: {
      tags: ["Laboratory"],
      summary: "Release a result ready for review (doctor only)",
      parameters: [
        { name: "id", in: "path", required: true, schema: { type: "integer" } },
      ],
      responses: {
        200: { description: "Lab result released to the patient" },
        403: jsonError,
        404: jsonError,
        409: jsonError,
      },
    },
  },
  "/patients/me/lab-orders": {
    get: {
      tags: ["Laboratory"],
      summary: "List lab orders for the authenticated patient",
      description: "Result details are omitted until the doctor releases them.",
      responses: {
        200: {
          description: "The patient's lab orders",
          content: {
            "application/json": {
              schema: {
                type: "array",
                items: { $ref: "#/components/schemas/LabOrder" },
              },
            },
          },
        },
      },
    },
  },
};
