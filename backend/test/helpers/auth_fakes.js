import { AppError } from "../../src/middleware/error_handler.js";

export function createContext(overrides = {}) {
  return {
    id: 1,
    firebase_uid: "uid-1",
    email: "user@example.com",
    full_name: "User One",
    phone: "+20 100 000 0000",
    gender: "female",
    is_active: true,
    role: "patient",
    patient_id: 10,
    doctor_id: null,
    permissions: ["patients.read_own"],
    ...overrides,
  };
}

export function createFakeAuthRepo({ users = {}, contexts = {} } = {}) {
  return {
    async findUserByEmail(email) {
      return users[email] ?? null;
    },
    async findContextByUid(uid) {
      return contexts[uid] ?? null;
    },
  };
}

export function createFakePatientsService({ registerError = null } = {}) {
  const calls = [];
  return {
    calls,
    async registerSelf(input) {
      calls.push(input);
      if (registerError) throw registerError;
      return { id: 10 };
    },
  };
}

export function createFakeAuthProvider(overrides = {}) {
  const calls = {
    signIn: [],
    createAccount: [],
    deleteAccount: [],
    disabled: [],
    revoked: [],
    reset: [],
  };

  return {
    calls,
    provider: {
      mode: "test",

      async verifyToken(token) {
        if (!token.startsWith("test:")) {
          throw new AppError(401, "Invalid authentication token.");
        }
        return { uid: token.slice(5) };
      },

      async signIn(input) {
        calls.signIn.push(input);
        if (overrides.signIn) return overrides.signIn(input);
        if (!input.user) {
          throw new AppError(401, "Email or password is incorrect.");
        }
        return {
          accessToken: `test:${input.user.firebase_uid}`,
          expiresIn: 3600,
          claims: {
            uid: input.user.firebase_uid,
            email: input.user.email ?? input.email,
          },
        };
      },

      async createAccount(input) {
        calls.createAccount.push(input);
        if (overrides.createAccount) return overrides.createAccount(input);
        return { uid: "test-new-uid" };
      },

      async startSession({ uid, email }) {
        return {
          accessToken: `test:${uid}`,
          expiresIn: 3600,
          claims: { uid, email },
        };
      },

      async deleteAccount(uid) {
        calls.deleteAccount.push(uid);
        if (overrides.deleteAccount) return overrides.deleteAccount(uid);
      },

      async setAccountDisabled(uid, disabled) {
        calls.disabled.push({ uid, disabled });
        if (overrides.setAccountDisabled) {
          return overrides.setAccountDisabled(uid, disabled);
        }
      },

      async revokeTokens(uid) {
        calls.revoked.push(uid);
        if (overrides.revokeTokens) return overrides.revokeTokens(uid);
      },

      async sendPasswordReset(email) {
        calls.reset.push(email);
        if (overrides.sendPasswordReset) {
          return overrides.sendPasswordReset(email);
        }
      },
    },
  };
}
