import { appointmentPaths } from "./appointment_paths.js";
import { authPaths } from "./auth_paths.js";
import { applyContract } from "./contract/decorate.js";
import { contractSchemas } from "./contract/response_schemas.js";
import { departmentPaths, doctorPaths } from "./directory_paths.js";
import { labStatisticsPaths } from "./lab_statistics_paths.js";
import { lilyPaths } from "./lily_paths.js";
import { notificationPaths } from "./notification_paths.js";
import { employeePaths } from "./employee_paths.js";
import { patientPaths } from "./patient_paths.js";
import { queuePaths } from "./queue_paths.js";
import { recordPaths } from "./record_paths.js";
import { openApiSchemas } from "./schemas.js";

export function buildOpenApiSpec() {
  const spec = {
    openapi: "3.0.3",
    info: {
      title: "Hospital Management System API",
      version: "1.0.0",
      description:
        "REST API under /api/v1/ for authentication, employee accounts, patients, Lily assistant, departments, doctors, appointments, queue management, notifications, lab results, and statistics.",
    },
    servers: [{ url: "/api/v1" }],
    components: {
      securitySchemes: {
        bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
      },
      schemas: { ...openApiSchemas, ...contractSchemas },
    },
    security: [{ bearerAuth: [] }],
    paths: {
      "/health": {
        get: {
          tags: ["System"],
          security: [],
          summary: "Health check",
          responses: {
            200: {
              description: "Service is healthy",
              content: {
                "application/json": {
                  schema: { $ref: "#/components/schemas/HealthResponse" },
                },
              },
            },
          },
        },
      },
      ...patientPaths,
      ...departmentPaths,
      ...doctorPaths,
      ...appointmentPaths,
      ...queuePaths,
      ...notificationPaths,
      ...labStatisticsPaths,
      ...recordPaths,
      ...lilyPaths,
      ...authPaths,
      ...employeePaths,
    },
  };
  return applyContract(spec);
}
