import { AppError } from "../middleware/error_handler.js";

export function parsePositiveInt(value, fieldName) {
  const num = Number(value);
  if (!Number.isInteger(num) || num <= 0) {
    throw new AppError(400, `${fieldName} must be a positive integer.`);
  }
  return num;
}

export function parseOptionalPositiveInt(value, fieldName) {
  if (value === undefined || value === null || value === "") {
    return null;
  }
  return parsePositiveInt(value, fieldName);
}

export function parseOptionalString(value) {
  return typeof value === "string" ? value.trim() || null : null;
}

export function parseIsoTimestamp(value, fieldName) {
  if (typeof value !== "string" || !value.trim()) {
    throw new AppError(400, `${fieldName} is required.`);
  }
  const hasTimezone = /(?:Z|[+-]\d{2}:\d{2})$/.test(value.trim());
  if (!hasTimezone) {
    throw new AppError(
      400,
      `${fieldName} must be an ISO-8601 timestamp with timezone offset or Z.`,
    );
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw new AppError(400, `${fieldName} is not a valid timestamp.`);
  }
  return parsed;
}
