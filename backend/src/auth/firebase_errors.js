import { AppError } from "../middleware/error_handler.js";

const INVALID_CREDENTIAL_CODES = new Set([
  "EMAIL_NOT_FOUND",
  "INVALID_PASSWORD",
  "INVALID_LOGIN_CREDENTIALS",
  "INVALID_EMAIL",
  "MISSING_PASSWORD",
]);

const INVALID_TOKEN_CODES = new Set([
  "auth/id-token-expired",
  "auth/id-token-revoked",
  "auth/invalid-id-token",
  "auth/invalid-argument",
  "auth/argument-error",
]);

const ADMIN_ERRORS = {
  "auth/email-already-exists": {
    status: 409,
    message: "An account with this email already exists.",
  },
  "auth/uid-already-exists": {
    status: 409,
    message: "This account already exists.",
  },
  "auth/user-not-found": {
    status: 404,
    message: "Firebase account not found.",
  },
  "auth/invalid-password": {
    status: 400,
    message: "password does not meet Firebase requirements.",
  },
};

function logCode(prefix, error) {
  console.error(`${prefix}: ${error?.code ?? "unknown"}`);
}

export function mapIdentityError(error) {
  if (error?.code === "USER_DISABLED") {
    return new AppError(403, "User account is deactivated.");
  }
  if (INVALID_CREDENTIAL_CODES.has(error?.code)) {
    return new AppError(401, "Email or password is incorrect.");
  }
  if (error?.code === "TOO_MANY_ATTEMPTS_TRY_LATER") {
    return new AppError(429, "Too many attempts. Try again later.");
  }
  if (error?.code === "EMAIL_EXISTS") {
    return new AppError(409, "An account with this email already exists.");
  }
  logCode("Firebase identity error", error);
  return new AppError(502, "Authentication service is unavailable.");
}

export function mapAdminError(error) {
  if (INVALID_TOKEN_CODES.has(error?.code)) {
    return new AppError(401, "Invalid or expired authentication token.");
  }
  const known = ADMIN_ERRORS[error?.code];
  if (known) return new AppError(known.status, known.message);
  logCode("Firebase Admin error", error);
  return new AppError(502, "Authentication service is unavailable.");
}
