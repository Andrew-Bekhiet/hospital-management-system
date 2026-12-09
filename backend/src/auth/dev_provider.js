import { randomUUID } from "node:crypto";
import { AppError } from "../middleware/error_handler.js";

function readDevUid(token) {
  if (typeof token !== "string" || !token.startsWith("dev:")) {
    throw new AppError(401, "Invalid authentication token.");
  }
  const uid = token.slice(4).trim();
  if (!uid) {
    throw new AppError(401, "Invalid authentication token.");
  }
  return uid;
}

export function createDevAuthProvider({ password }) {
  const revokedUids = new Set();

  return {
    mode: "dev",

    async verifyToken(token) {
      const uid = readDevUid(token);
      if (revokedUids.has(uid)) {
        throw new AppError(401, "Authentication token has been revoked.");
      }
      return { uid };
    },

    async signIn({ email, password: supplied, user }) {
      if (!password) {
        throw new AppError(
          503,
          "Dev login is not configured. Set DEV_AUTH_PASSWORD.",
        );
      }
      if (!user || supplied !== password) {
        throw new AppError(401, "Email or password is incorrect.");
      }
      revokedUids.delete(user.firebase_uid);
      return {
        accessToken: `dev:${user.firebase_uid}`,
        expiresIn: null,
        claims: { uid: user.firebase_uid, email: user.email ?? email },
      };
    },

    async startSession({ uid, email }) {
      revokedUids.delete(uid);
      return {
        accessToken: `dev:${uid}`,
        expiresIn: null,
        claims: { uid, email },
      };
    },

    async createAccount() {
      return { uid: `dev-${randomUUID()}` };
    },

    async deleteAccount(uid) {
      revokedUids.delete(uid);
    },

    async setAccountDisabled(uid, disabled) {
      if (disabled) revokedUids.add(uid);
      else revokedUids.delete(uid);
    },

    async revokeTokens(uid) {
      revokedUids.add(uid);
    },

    async sendPasswordReset() {
      // Dev mode has no mail transport; the endpoint stays enumeration-safe.
    },
  };
}
