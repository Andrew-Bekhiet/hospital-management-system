import {
  ERROR_FORMAT,
  STANDARD_ERRORS,
  SUCCESS_FORMAT,
  errorBody,
} from "./formats.js";
import { CONTRACT_META } from "./meta.js";
import { API_TAGS, OPERATIONS } from "./operations/index.js";
import {
  PERMISSIONS,
  ROLE_CODES,
  ROLES,
  permissionModules,
  rolesForPermissions,
} from "./roles.js";

const HTTP_METHODS = ["get", "post", "patch", "put", "delete"];

const AGREEMENT_TEXT =
  "The backend owner and the frontend owners confirm this version in the HOS-26 review. After confirmation, any change to a field, status, or permission is a contract change: update the source of truth, run `npm run docs:api`, and bump the contract version.";

const ERROR_DESCRIPTIONS = {
  400: "Validation error",
  401: "Authentication required",
  403: "Permission denied",
  404: "Not found",
  409: "Conflicts with current state",
  422: "Time is not an available slot",
  429: "Too many attempts",
  500: "Internal server error",
  502: "Authentication service unavailable",
};

function rolesFor(meta) {
  if (meta.auth === "permission") {
    return rolesForPermissions(meta.permissions, meta.mode ?? "any");
  }
  if (meta.auth === "public") return [];
  return ROLE_CODES;
}

function setRequestExample(operation, example) {
  const content = operation.requestBody?.content?.["application/json"];
  if (!content) {
    throw new Error(
      `${operation.operationId} declares a request example without a JSON request body.`,
    );
  }
  operation.requestBody = {
    ...operation.requestBody,
    content: {
      ...operation.requestBody.content,
      "application/json": { ...content, example },
    },
  };
}

function setSuccessExample(operation, success) {
  const response = operation.responses?.[success.status];
  if (!response) {
    throw new Error(
      `${operation.operationId} does not declare its ${success.status} response.`,
    );
  }
  if (success.body === null) return;
  const content = response.content?.["application/json"];
  if (!content) {
    throw new Error(
      `${operation.operationId} does not declare a JSON body for ${success.status}.`,
    );
  }
  operation.responses[success.status] = {
    ...response,
    content: {
      ...response.content,
      "application/json": { ...content, example: success.body },
    },
  };
}

function ensureErrorResponse(operation, status, message) {
  const existing = operation.responses[status] ?? {};
  const existingContent = existing.content?.["application/json"] ?? {
    schema: { $ref: "#/components/schemas/ErrorResponse" },
  };
  operation.responses[status] = {
    ...existing,
    description: ERROR_DESCRIPTIONS[status] ?? "Error response",
    content: {
      ...existing.content,
      "application/json": {
        ...existingContent,
        example: errorBody(status, message),
      },
    },
  };
}

function applyErrors(operation, meta) {
  const statuses = new Set(meta.errors);
  if (meta.auth !== "public") statuses.add(401);
  if (meta.auth === "token" || meta.auth === "permission") {
    statuses.add(403);
  }
  for (const status of [...statuses].sort((left, right) => left - right)) {
    ensureErrorResponse(
      operation,
      status,
      meta.errorMessages?.[status] ?? STANDARD_ERRORS[status],
    );
  }
}

function decorateOperation(operation, meta) {
  operation.operationId = meta.operationId;
  operation["x-status"] = meta.status;
  operation["x-auth"] = meta.auth;
  operation["x-scope"] = meta.scope;
  operation["x-roles"] = rolesFor(meta);
  if (meta.reviewPr) operation["x-review-pr"] = meta.reviewPr;
  if (meta.auth === "permission") {
    operation["x-permission"] = meta.permissions;
    operation["x-permission-mode"] = meta.mode ?? "any";
  }
  if (meta.auth === "public") operation.security = [];
  if (meta.notes?.length) {
    operation["x-notes"] = meta.notes;
    operation.description ??= meta.notes.map((note) => `- ${note}`).join("\n");
  }
  if (meta.request) setRequestExample(operation, meta.request);
  setSuccessExample(operation, meta.response);
  applyErrors(operation, meta);
}

export function applyContract(spec) {
  for (const [path, pathItem] of Object.entries(spec.paths)) {
    for (const method of HTTP_METHODS) {
      const operation = pathItem[method];
      if (!operation) continue;
      const key = `${method.toUpperCase()} ${path}`;
      const meta = OPERATIONS[key];
      if (!meta) {
        throw new Error(
          `OpenAPI operation ${key} has no entry in the API contract registry.`,
        );
      }
      decorateOperation(operation, meta);
    }
  }

  spec.tags = API_TAGS;
  spec.info.description =
    "REST API under /api/v1/. This OpenAPI document is the agreed contract: one success format, one error format, a permission matrix for the five roles, and a request and response example for every endpoint. The same content is published in " +
    `${CONTRACT_META.documentPath}. Access is recorded per operation in x-auth, x-permission, x-roles, and x-scope. ` +
    AGREEMENT_TEXT;
  spec["x-contract"] = {
    version: CONTRACT_META.version,
    ratified_on: CONTRACT_META.ratifiedOn,
    base_url: CONTRACT_META.baseUrl,
    timezone: CONTRACT_META.timezone,
    document: CONTRACT_META.documentPath,
    agreement: AGREEMENT_TEXT,
    success_format: SUCCESS_FORMAT,
    error_format: ERROR_FORMAT,
    roles: ROLES,
    permission_matrix: PERMISSIONS,
    permission_modules: permissionModules(),
  };
  return spec;
}
