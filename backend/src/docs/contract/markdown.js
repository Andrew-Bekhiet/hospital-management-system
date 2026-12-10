import { renderEndpoints } from "./markdown_endpoints.js";
import {
  renderConventions,
  renderHeader,
  renderPermissionMatrix,
} from "./markdown_sections.js";

export function renderApiContract(spec) {
  const lines = [
    ...renderHeader(spec),
    ...renderConventions(spec),
    ...renderPermissionMatrix(spec),
    ...renderEndpoints(spec),
  ];
  return `${lines
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trimEnd()}\n`;
}
