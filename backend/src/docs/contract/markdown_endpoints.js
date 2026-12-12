import { STANDARD_ERRORS } from "./formats.js";
import { roleLabel } from "./roles.js";

function codeBlock(value) {
  return ["```json", JSON.stringify(value, null, 2), "```"];
}

function entriesFor(spec, tag) {
  const entries = [];
  for (const [path, pathItem] of Object.entries(spec.paths)) {
    for (const [method, operation] of Object.entries(pathItem)) {
      if (operation?.tags?.[0] === tag)
        entries.push({ method, path, operation });
    }
  }
  return entries;
}

function statusLabel(operation) {
  if (operation["x-status"] !== "in-review") return "Implemented";
  return `In review (PR #${operation["x-review-pr"]})`;
}

function accessLabel(operation) {
  if (operation["x-auth"] === "public") return "Public";
  if (operation["x-auth"] === "permission") {
    const mode = operation["x-permission-mode"] === "all" ? "all of" : "any of";
    const codes = operation["x-permission"]
      .map((code) => `\`${code}\``)
      .join(", ");
    return `${mode} ${codes}`;
  }
  return "Any signed-in user";
}

function rolesLabel(operation) {
  if (operation["x-auth"] === "public") return "Public";
  if (operation["x-auth"] !== "permission") return "Any signed-in user";
  const roles = operation["x-roles"] ?? [];
  if (roles.length === 5) return "All roles";
  return roles.map(roleLabel).join(", ");
}

function parameterType(schema = {}) {
  const parts = [schema.type ?? "object"];
  if (schema.format) parts.push(schema.format);
  let text = parts.join(" ");
  if (schema.enum) text += ` — ${schema.enum.join(", ")}`;
  if (schema.default !== undefined) text += ` (default ${schema.default})`;
  return text;
}

function renderParameters(operation) {
  if (!operation.parameters?.length) return [];
  const lines = [
    "**Parameters**",
    "",
    "| Name | In | Type | Required | Description |",
    "| --- | --- | --- | :---: | --- |",
  ];
  for (const parameter of operation.parameters) {
    const description =
      parameter.description ??
      (parameter.in === "path" ? "Resource identifier." : "Optional filter.");
    lines.push(
      `| \`${parameter.name}\` | ${parameter.in} | ` +
        `${parameterType(parameter.schema)} | ${parameter.required ? "Yes" : "No"} | ` +
        `${description} |`,
    );
  }
  lines.push("");
  return lines;
}

function renderRequest(operation) {
  const content = operation.requestBody?.content?.["application/json"];
  if (!content) {
    return [
      "**Request:** no body." +
        (operation.parameters?.length ? " Parameters are listed above." : ""),
      "",
    ];
  }
  return ["**Request**", "", ...codeBlock(content.example), ""];
}

function successResponse(operation) {
  const status = Object.keys(operation.responses)
    .map(Number)
    .filter((code) => code >= 200 && code < 300)
    .sort((left, right) => left - right)[0];
  return { status, response: operation.responses[status] };
}

function renderResponse(operation) {
  const { status, response } = successResponse(operation);
  if (response?.content?.["application/pdf"]) {
    return [
      `**Response \`${status}\`:** a PDF file (\`application/pdf\`).`,
      "",
    ];
  }
  const content = response?.content?.["application/json"];
  if (!content) {
    return [`**Response \`${status}\`:** empty body.`, ""];
  }
  return [`**Response \`${status}\`**`, "", ...codeBlock(content.example), ""];
}

function renderErrors(operation) {
  const statuses = Object.keys(operation.responses)
    .map(Number)
    .filter((code) => code >= 400)
    .sort((left, right) => left - right);
  if (statuses.length === 0) return ["**Errors:** none declared.", ""];
  const parts = statuses.map((status) => {
    const response = operation.responses[status];
    const example = response.content?.["application/json"]?.example;
    const standard = STANDARD_ERRORS[status];
    const extra =
      example?.message && example.message !== standard
        ? ` — "${example.message}"`
        : "";
    return `\`${status}\` ${response.description}${extra}`;
  });
  return [`**Errors:** ${parts.join(" · ")}`, ""];
}

function renderOperation(method, path, operation) {
  const lines = [
    `#### \`${method.toUpperCase()} ${path}\``,
    "",
    `${accessLabel(operation)} · ${statusLabel(operation)}`,
    "",
    operation.summary,
    "",
  ];
  if (operation["x-scope"]) {
    lines.push(`**Scope:** ${operation["x-scope"]}`, "");
  }
  if (operation["x-notes"]?.length) {
    for (const note of operation["x-notes"]) lines.push(`- ${note}`);
    lines.push("");
  }
  lines.push(...renderParameters(operation));
  lines.push(...renderRequest(operation));
  lines.push(...renderResponse(operation));
  lines.push(...renderErrors(operation));
  return lines;
}

function renderGroupIndex(entries) {
  const lines = [
    "| Method | Path | Who | Status |",
    "| --- | --- | --- | --- |",
  ];
  for (const { method, path, operation } of entries) {
    lines.push(
      `| \`${method.toUpperCase()}\` | \`${path}\` | ` +
        `${rolesLabel(operation)} | ${statusLabel(operation)} |`,
    );
  }
  lines.push("");
  return lines;
}

export function renderEndpoints(spec) {
  const lines = [
    "## 3. Endpoints",
    "",
    "Each group below lists its endpoints, the roles that can call them, and a " +
      "request and response example. The examples are the same objects rendered " +
      "in Swagger.",
    "",
    "### 3.0 Index",
    "",
  ];
  for (const tag of spec.tags) {
    const entries = entriesFor(spec, tag.name);
    if (entries.length === 0) continue;
    for (const { method, path } of entries) {
      lines.push(`- \`${method.toUpperCase()} ${path}\` — ${tag.name}`);
    }
  }
  lines.push("");

  let section = 1;
  for (const tag of spec.tags) {
    const entries = entriesFor(spec, tag.name);
    if (entries.length === 0) continue;
    lines.push(`### 3.${section} ${tag.name}`, "");
    if (tag.description) lines.push(`${tag.description}`, "");
    lines.push(...renderGroupIndex(entries));
    for (const { method, path, operation } of entries) {
      lines.push(...renderOperation(method, path, operation));
    }
    section += 1;
  }
  return lines;
}
