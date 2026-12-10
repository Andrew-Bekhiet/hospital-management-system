// Shared readers for the API-contract drift tests: the live Express routes,
// the OpenAPI operations, and the two human-owned sources of the permission
// matrix (`database/seed/roles_and_permissions.sql` and erd.md section 6.4).

import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const SEED_PATH = fileURLToPath(
  new URL("../../../database/seed/roles_and_permissions.sql", import.meta.url),
);
const ERD_PATH = fileURLToPath(
  new URL("../../../documentation/database/erd.md", import.meta.url),
);
const DOCUMENT_PATH = fileURLToPath(
  new URL("../../../documentation/api-contract.md", import.meta.url),
);

export const paths = {
  seed: SEED_PATH,
  erd: ERD_PATH,
  contract: DOCUMENT_PATH,
};

function layerMountPath(layer) {
  if (layer.regexp.fast_slash) return "";
  const source = layer.regexp.source;
  if (!source.startsWith("^\\/")) return null;
  const suffix = "\\/?(?=\\/|$)";
  let body = source.slice(3);
  if (body === "?(?=\\/|$)") return "";
  if (body.endsWith(suffix)) body = body.slice(0, -suffix.length);
  body = body.replaceAll("\\/", "/");
  return body ? `/${body}` : null;
}

export function collectApiRoutes(app) {
  const routes = new Set();
  function walk(stack, prefix) {
    for (const layer of stack) {
      if (layer.route) {
        const path = `${prefix}${layer.route.path}`.replace(
          /:([A-Za-z0-9_]+)/g,
          "{$1}",
        );
        for (const method of Object.keys(layer.route.methods)) {
          routes.add(`${method.toUpperCase()} ${path}`);
        }
        continue;
      }
      if (layer.name !== "router" || !layer.handle?.stack) continue;
      const mount = layerMountPath(layer);
      if (mount === null) continue;
      walk(layer.handle.stack, `${prefix}${mount}`);
    }
  }
  walk(app._router.stack, "");
  return [...routes]
    .filter((key) => key.includes(" /api/v1/"))
    .map((key) => key.replace("/api/v1", ""))
    .sort();
}

export function collectSpecOperations(spec) {
  const operations = new Map();
  for (const [path, pathItem] of Object.entries(spec.paths)) {
    for (const [method, operation] of Object.entries(pathItem)) {
      if (!operation || typeof operation !== "object") continue;
      if (!operation.operationId) continue;
      operations.set(`${method.toUpperCase()} ${path}`, operation);
    }
  }
  return operations;
}

export async function readSeedMatrix() {
  const sql = await readFile(SEED_PATH, "utf8");
  const roles = [
    ...sql.matchAll(
      /\('([a-z_]+)', '([^']*)',\s*\n\s*'((?:[^']|'')*)',\s*\n\s*true\)/g,
    ),
  ].map((match) => ({
    code: match[1],
    label: match[2],
    description: match[3].replaceAll("''", "'"),
  }));

  const permissions = [
    ...sql.matchAll(/^\s*\('([a-z_]+\.[a-z_]+)', '([a-z_]+)',$/gm),
  ].map((match) => ({ code: match[1], module: match[2] }));

  const grants = [
    ...sql.matchAll(/^\s*\('([a-z_]+)', '([a-z_]+\.[a-z_]+)'\),?$/gm),
  ].map((match) => ({ role: match[1], permission: match[2] }));

  return { roles, permissions, grants };
}

export async function readErdMatrix() {
  const erd = await readFile(ERD_PATH, "utf8");
  const section = erd.split("### 6.4")[1]?.split("## 7.")[0] ?? "";
  const matrix = new Map();
  for (const match of section.matchAll(/^\| `([a-z_.]+)` \|(.*)\|\s*$/gm)) {
    matrix.set(
      match[1],
      match[2]
        .split("|")
        .map((cell) => cell.trim())
        .flatMap((cell, index) => (cell === "✓" ? [index] : [])),
    );
  }
  return { section, matrix };
}

export async function readGeneratedContract() {
  return readFile(DOCUMENT_PATH, "utf8");
}
