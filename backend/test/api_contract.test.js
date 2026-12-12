import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { format } from "prettier";
import { createApp } from "../src/app.js";
import { renderApiContract } from "../src/docs/contract/markdown.js";
import {
  IN_REVIEW_OPERATIONS,
  OPERATIONS,
} from "../src/docs/contract/operations/index.js";
import { PERMISSIONS, ROLE_CODES } from "../src/docs/contract/roles.js";
import { buildOpenApiSpec } from "../src/docs/openapi.js";
import { AppError, errorHandler } from "../src/middleware/error_handler.js";
import {
  collectApiRoutes,
  collectSpecOperations,
  readGeneratedContract,
} from "./helpers/contract_source.js";
import { createSeededFakeDb } from "./helpers/fake_db.js";

const spec = buildOpenApiSpec();
const specOperations = collectSpecOperations(spec);
const liveRoutes = collectApiRoutes(createApp({ db: createSeededFakeDb() }));
const permissionsByCode = new Map(
  PERMISSIONS.map((permission) => [permission.code, permission.roles]),
);

function implementedOperations() {
  return Object.entries(OPERATIONS)
    .filter(([, meta]) => meta.status === "implemented")
    .map(([key]) => key)
    .sort();
}

function successStatuses(operation) {
  return Object.keys(operation.responses)
    .map(Number)
    .filter((status) => status >= 200 && status < 300);
}

function assertSuccessBody(label, response) {
  const pdf = response.content?.["application/pdf"];
  if (pdf) {
    assert.deepEqual(
      pdf.schema,
      { type: "string", format: "binary" },
      `${label} PDF must be a binary string`,
    );
    return;
  }
  const success = response.content?.["application/json"];
  assert.ok(success?.schema, `${label} has no success schema`);
  assert.ok(success.example, `${label} has no success example`);
}

describe("API contract (HOS-26)", () => {
  it("covers every Express route and no undeclared route", () => {
    assert.deepEqual(
      [...specOperations.keys()].sort(),
      Object.keys(OPERATIONS).sort(),
    );
    assert.deepEqual(liveRoutes, implementedOperations());
    for (const key of IN_REVIEW_OPERATIONS) {
      assert.equal(
        liveRoutes.includes(key),
        false,
        `${key} is marked in-review but is mounted on this branch; update its contract status.`,
      );
    }
  });

  it("declares access, scope, status and roles on every operation", () => {
    for (const [key, operation] of specOperations) {
      assert.ok(operation.summary, key);
      assert.equal(operation.tags.length, 1, key);
      assert.ok(
        ["implemented", "in-review"].includes(operation["x-status"]),
        key,
      );
      assert.ok(
        ["public", "token", "permission"].includes(operation["x-auth"]),
        key,
      );
      assert.ok(operation["x-scope"], key);
      assert.ok(Array.isArray(operation["x-roles"]), key);

      if (operation["x-status"] === "in-review") {
        assert.ok([13, 14].includes(operation["x-review-pr"]), key);
      } else {
        assert.equal(operation["x-review-pr"], undefined, key);
      }

      if (operation["x-auth"] !== "permission") {
        assert.equal(operation["x-permission"], undefined, key);
        continue;
      }

      const codes = operation["x-permission"];
      const mode = operation["x-permission-mode"];
      assert.ok(codes.length > 0, key);
      assert.ok(["any", "all"].includes(mode), key);
      for (const role of ROLE_CODES) {
        const checks = codes.map((code) =>
          permissionsByCode.get(code)?.includes(role),
        );
        const granted =
          mode === "all" ? checks.every(Boolean) : checks.some(Boolean);
        assert.equal(
          operation["x-roles"].includes(role),
          granted,
          `${key}: ${role} role does not match its permissions`,
        );
      }
    }
  });

  it("gives every operation a request example when it takes a body and always a success example", () => {
    for (const [key, operation] of specOperations) {
      if (operation.requestBody) {
        const request = operation.requestBody.content?.["application/json"];
        assert.ok(request?.example, `${key} has no request example`);
      }

      const statuses = successStatuses(operation);
      assert.ok(statuses.length > 0, `${key} has no success response`);
      for (const status of statuses) {
        const response = operation.responses[status];
        if (status === 204) {
          assert.equal(response.content, undefined, `${key} 204 must be empty`);
          continue;
        }
        assertSuccessBody(`${key} ${status}`, response);
      }
    }
  });

  it("uses the one error format for every error response", () => {
    for (const [key, operation] of specOperations) {
      for (const [status, response] of Object.entries(operation.responses)) {
        if (Number(status) < 400) continue;
        const content = response.content?.["application/json"];
        assert.ok(content, `${key} ${status} has no JSON body`);
        assert.deepEqual(
          content.schema,
          { $ref: "#/components/schemas/ErrorResponse" },
          `${key} ${status} does not use ErrorResponse`,
        );
        assert.deepEqual(
          Object.keys(content.example),
          ["message"],
          `${key} ${status} example is not the error shape`,
        );
        assert.equal(
          typeof content.example.message,
          "string",
          `${key} ${status}`,
        );
      }
    }
  });

  it("publishes documentation/api-contract.md generated from this spec", async () => {
    const expected = await format(renderApiContract(spec), {
      parser: "markdown",
    });
    assert.equal(
      await readGeneratedContract(),
      expected,
      "documentation/api-contract.md is stale; run `npm run docs:api`.",
    );
  });

  it("confirms the shapes the Flutter client builds against", () => {
    const register = spec.paths["/auth/register"].post;
    assert.ok(register.responses[201], "registration returns 201");
    const registered =
      register.responses[201].content["application/json"].example;
    assert.equal(typeof registered.access_token, "string");
    assert.equal(typeof registered.user.id, "number");
    assert.equal(typeof registered.user.name, "string");
    assert.equal(typeof registered.user.role, "string");

    const login = spec.paths["/auth/login"].post;
    const loggedIn = login.responses[200].content["application/json"].example;
    assert.deepEqual(
      Object.keys(loggedIn).sort(),
      Object.keys(registered).sort(),
    );

    const me =
      spec.paths["/patients/me"].get.responses[200].content["application/json"]
        .example;
    for (const field of [
      "id",
      "name",
      "email",
      "phone",
      "address",
      "emergency_contact",
    ]) {
      assert.ok(field in me, `GET /patients/me is missing ${field}`);
    }
    assert.equal(Number.isInteger(me.id), true);

    const update =
      spec.paths["/patients/me"].patch.requestBody.content["application/json"]
        .example;
    for (const field of ["name", "phone", "address", "emergency_contact"]) {
      assert.ok(field in update, `PATCH /patients/me is missing ${field}`);
    }

    const errorFormat = spec["x-contract"].error_format;
    assert.deepEqual(Object.keys(errorFormat.schema.properties), [
      "message",
      "errors",
    ]);
    assert.deepEqual(Object.keys(errorFormat.errorsExample.errors), [
      "emergency_contact.phone",
    ]);
  });

  it("serializes field errors under errors with dotted keys", () => {
    const res = {
      statusCode: 0,
      status(code) {
        this.statusCode = code;
        return this;
      },
      json(body) {
        this.body = body;
        return this;
      },
    };
    errorHandler(
      new AppError(400, "Request validation failed.", {
        "emergency_contact.phone": ["Emergency contact phone is required."],
      }),
      {},
      res,
      () => {},
    );
    assert.equal(res.statusCode, 400);
    assert.deepEqual(res.body, {
      message: "Request validation failed.",
      errors: {
        "emergency_contact.phone": ["Emergency contact phone is required."],
      },
    });
  });
});
