import { AppError } from "../middleware/error_handler.js";
import { parseIsoDate } from "./cairo_time.js";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function requireText(value, fieldName, { maxLength = 200 } = {}) {
  if (typeof value !== "string" || !value.trim()) {
    throw new AppError(400, `${fieldName} is required.`);
  }
  const trimmed = value.trim();
  if (trimmed.length > maxLength) {
    throw new AppError(
      400,
      `${fieldName} must be at most ${maxLength} characters.`,
    );
  }
  return trimmed;
}

export function optionalText(value, fieldName, { maxLength = 200 } = {}) {
  if (value === undefined || value === null) return null;
  if (typeof value !== "string") {
    throw new AppError(400, `${fieldName} must be a string.`);
  }
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (trimmed.length > maxLength) {
    throw new AppError(
      400,
      `${fieldName} must be at most ${maxLength} characters.`,
    );
  }
  return trimmed;
}

export function normalizeEmail(value) {
  const email = requireText(value, "email", { maxLength: 254 }).toLowerCase();
  if (!EMAIL_PATTERN.test(email)) {
    throw new AppError(400, "email must be a valid email address.");
  }
  return email;
}

export function requirePassword(value) {
  if (typeof value !== "string" || value.length < 8) {
    throw new AppError(400, "password must be at least 8 characters.");
  }
  if (value.length > 128) {
    throw new AppError(400, "password must be at most 128 characters.");
  }
  return value;
}

export function optionalIsoDate(value, fieldName) {
  if (value === undefined || value === null || value === "") return null;
  if (typeof value !== "string") {
    throw new AppError(400, `${fieldName} must use YYYY-MM-DD format.`);
  }
  parseIsoDate(value);
  return value;
}
