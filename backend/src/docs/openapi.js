import { appointmentPaths } from "./appointment_paths.js";
import { clinicalPaths } from "./clinical_paths.js";
import { departmentPaths, doctorPaths } from "./directory_paths.js";
import { laboratoryPaths } from "./laboratory_paths.js";
import { patientPaths } from "./patient_paths.js";
import { queuePaths } from "./queue_paths.js";
import { openApiSchemas } from "./schemas.js";

export function buildOpenApiSpec() {
  return {
    openapi: "3.0.3",
    info: {
      title: "Hospital Management System API",
      version: "1.0.0",
      description:
        "REST API under /api/v1/ for patients, departments, doctors, appointments, queues, and clinical records.",
    },
    servers: [{ url: "/api/v1" }],
    components: {
      securitySchemes: {
        bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
      },
      schemas: openApiSchemas,
    },
    security: [{ bearerAuth: [] }],
    paths: {
      "/health": {
        get: {
          tags: ["System"],
          security: [],
          summary: "Health check",
          responses: { 200: { description: "Service is healthy" } },
        },
      },
      ...patientPaths,
      ...departmentPaths,
      ...doctorPaths,
      ...appointmentPaths,
      ...queuePaths,
      ...clinicalPaths,
      ...laboratoryPaths,
    },
  };
}
