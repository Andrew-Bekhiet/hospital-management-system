import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { PERMISSIONS, ROLES } from "../src/docs/contract/roles.js";
import { buildOpenApiSpec } from "../src/docs/openapi.js";
import { readErdMatrix, readSeedMatrix } from "./helpers/contract_source.js";

const roleCodes = ROLES.map((role) => role.code);

describe("Permission matrix (HOS-26)", () => {
  it("matches database/seed/roles_and_permissions.sql exactly", async () => {
    const seed = await readSeedMatrix();
    assert.deepEqual(seed.roles, ROLES);
    assert.deepEqual(
      seed.permissions.map((permission) => permission.code).sort(),
      PERMISSIONS.map((permission) => permission.code).sort(),
    );

    const moduleByCode = new Map(
      PERMISSIONS.map((permission) => [permission.code, permission.module]),
    );
    for (const seeded of seed.permissions) {
      assert.equal(
        seeded.module,
        moduleByCode.get(seeded.code),
        `${seeded.code} module drift`,
      );
    }

    const contractGrants = PERMISSIONS.flatMap((permission) =>
      permission.roles.map((role) => `${role}:${permission.code}`),
    ).sort();
    const seedGrants = seed.grants
      .map((grant) => `${grant.role}:${grant.permission}`)
      .sort();
    assert.deepEqual(seedGrants, contractGrants);
  });

  it("matches the ratified matrix in documentation/database/erd.md section 6.4", async () => {
    const { section, matrix } = await readErdMatrix();
    assert.ok(section.includes("Role → permission matrix"));
    for (const role of ROLES) {
      assert.ok(
        section.includes(`| ${role.label} `),
        `matrix has no ${role.label} column`,
      );
    }
    assert.equal(matrix.size, PERMISSIONS.length);

    for (const permission of PERMISSIONS) {
      const cells = matrix.get(permission.code);
      assert.ok(cells, `${permission.code} is missing from the ERD matrix`);
      const erdRoles = cells.map((index) => roleCodes[index]).sort();
      assert.deepEqual(erdRoles, [...permission.roles].sort(), permission.code);
    }
  });

  it("publishes the same matrix in the OpenAPI document", () => {
    const contract = buildOpenApiSpec()["x-contract"];
    assert.deepEqual(contract.roles, ROLES);
    assert.deepEqual(contract.permission_matrix, PERMISSIONS);
    assert.ok(contract.success_format);
    assert.ok(contract.error_format);
  });
});
