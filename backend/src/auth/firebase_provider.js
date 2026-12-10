import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import {
  createIdentityToolkitClient,
  IdentityToolkitError,
} from "./identity_toolkit.js";
import { mapAdminError, mapIdentityError } from "./firebase_errors.js";

function emulatorHost() {
  return process.env.FIREBASE_AUTH_EMULATOR_HOST ?? "";
}

function ensureFirebaseApp(config) {
  if (getApps().length > 0) return;

  const host = emulatorHost();
  if (host) {
    initializeApp({ projectId: config.projectId || "demo-hms" });
    return;
  }

  const missing = [
    ["FIREBASE_PROJECT_ID", config.projectId],
    ["FIREBASE_CLIENT_EMAIL", config.clientEmail],
    ["FIREBASE_PRIVATE_KEY", config.privateKey],
  ]
    .filter(([, value]) => !value)
    .map(([name]) => name);

  if (missing.length > 0) {
    throw new Error(
      `AUTH_MODE=firebase requires ${missing.join(", ")} (or FIREBASE_AUTH_EMULATOR_HOST).`,
    );
  }

  initializeApp({
    credential: cert({
      projectId: config.projectId,
      clientEmail: config.clientEmail,
      privateKey: config.privateKey,
    }),
  });
}

function resolveApiKey(config) {
  if (config.apiKey) return config.apiKey;
  if (emulatorHost()) return "demo-key";
  throw new Error("AUTH_MODE=firebase requires FIREBASE_API_KEY.");
}

function resolveBaseUrl(config) {
  if (config.authBaseUrl) return config.authBaseUrl;
  const host = emulatorHost();
  if (host) return `http://${host}/identitytoolkit.googleapis.com`;
  return undefined;
}

export function createFirebaseAuthProvider(config) {
  ensureFirebaseApp(config);
  const auth = getAuth();
  const identity = createIdentityToolkitClient({
    apiKey: resolveApiKey(config),
    baseUrl: resolveBaseUrl(config),
  });

  async function verifyToken(token) {
    try {
      const decoded = await auth.verifyIdToken(token, true);
      return { uid: decoded.uid, email: decoded.email ?? null };
    } catch (error) {
      throw mapAdminError(error);
    }
  }

  async function signInWithPassword(email, password) {
    let session;
    try {
      session = await identity.signInWithPassword(email, password);
    } catch (error) {
      throw mapIdentityError(error);
    }
    const claims = await verifyToken(session.idToken);
    return {
      accessToken: session.idToken,
      expiresIn: session.expiresIn,
      claims: { uid: claims.uid, email: claims.email ?? email },
    };
  }

  async function adminAction(action) {
    try {
      return await action();
    } catch (error) {
      throw mapAdminError(error);
    }
  }

  return {
    mode: "firebase",
    verifyToken,

    async signIn({ email, password }) {
      return signInWithPassword(email, password);
    },

    async startSession({ email, password }) {
      return signInWithPassword(email, password);
    },

    async createAccount({ email, password, name }) {
      return adminAction(async () => {
        const user = await auth.createUser({
          email,
          password,
          displayName: name,
        });
        return { uid: user.uid };
      });
    },

    async deleteAccount(uid) {
      return adminAction(() => auth.deleteUser(uid));
    },

    async setAccountDisabled(uid, disabled) {
      return adminAction(() => auth.updateUser(uid, { disabled }));
    },

    async revokeTokens(uid) {
      return adminAction(() => auth.revokeRefreshTokens(uid));
    },

    async sendPasswordReset(email) {
      try {
        await identity.sendPasswordResetEmail(email);
      } catch (error) {
        if (
          error instanceof IdentityToolkitError &&
          (error.code === "EMAIL_NOT_FOUND" || error.code === "INVALID_EMAIL")
        ) {
          return;
        }
        throw mapIdentityError(error);
      }
    },
  };
}
