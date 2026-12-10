import { writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { format } from "prettier";
import { renderApiContract } from "../src/docs/contract/markdown.js";
import { buildOpenApiSpec } from "../src/docs/openapi.js";

const target = fileURLToPath(
  new URL("../../documentation/api-contract.md", import.meta.url),
);

const markdown = await format(renderApiContract(buildOpenApiSpec()), {
  parser: "markdown",
});
await writeFile(target, markdown, "utf8");
console.log(`Wrote ${target}`);
