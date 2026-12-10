import { AppError } from "../../middleware/error_handler.js";
import {
  normalizeEmail,
  requirePassword,
  requireText,
} from "../../utils/people_input.js";

const RESET_MESSAGE =
  "If an account exists for that email, we have sent a reset link.";

function requireLoginPassword(value) {
  if (typeof value !== "string" || !value) {
    throw new AppError(400, "password is required.");
  }
  return value;
}

function permissionsOf(context) {
  const values =
    context.permissions instanceof Set
      ? [...context.permissions]
      : (context.permissions ?? []);
  return [...values].sort();
}

function toAuthUser(context) {
  return {
    id: Number(context.id),
    name: context.full_name,
    email: context.email,
    role: context.role,
    permissions: permissionsOf(context),
  };
}

function toSessionDto(session, context) {
  return {
    access_token: session.accessToken,
    token_type: "Bearer",
    expires_in: session.expiresIn ?? null,
    user: toAuthUser(context),
  };
}

function toCurrentUser(user) {
  return {
    id: Number(user.id),
    name: user.name,
    email: user.email,
    phone: user.phone ?? null,
    gender: user.gender ?? null,
    role: user.role,
    is_active: true,
    permissions: permissionsOf(user),
    patient_id: user.patientId ?? null,
    doctor_id: user.doctorId ?? null,
  };
}

async function safeDeleteAccount(provider, uid) {
  try {
    await provider.deleteAccount(uid);
  } catch (error) {
    console.error(`Could not remove orphaned Firebase user: ${error?.code}`);
  }
}

function patientProfileInput(input, identity) {
  const data = input ?? {};
  return {
    email: identity.email,
    name: identity.name,
    phone: identity.phone,
    gender: data.gender,
    dateOfBirth: data.date_of_birth,
    address: data.address,
    emergencyContact: data.emergency_contact,
  };
}

export function createAuthService({ repo, patientsService, provider }) {
  async function activeContext(uid) {
    const context = await repo.findContextByUid(uid);
    if (!context) {
      throw new AppError(403, "User profile is not registered.");
    }
    if (!context.is_active) {
      throw new AppError(403, "User account is deactivated.");
    }
    return context;
  }

  return {
    async login(input) {
      const data = input ?? {};
      const email = normalizeEmail(data.email);
      const password = requireLoginPassword(data.password);
      const user = await repo.findUserByEmail(email);
      const session = await provider.signIn({ email, password, user });
      const context = await activeContext(session.claims.uid);
      return toSessionDto(session, context);
    },

    async register(input) {
      const data = input ?? {};
      const email = normalizeEmail(data.email);
      const password = requirePassword(data.password);
      const name = requireText(data.name, "name");
      const phone = requireText(data.phone, "phone", { maxLength: 40 });

      const existing = await repo.findUserByEmail(email);
      if (existing) {
        throw new AppError(409, "An account with this email already exists.");
      }

      const account = await provider.createAccount({ email, password, name });
      try {
        const session = await provider.startSession({
          uid: account.uid,
          email,
          password,
        });
        await patientsService.registerSelf({
          claims: { uid: account.uid, email },
          input: patientProfileInput(data, { email, name, phone }),
        });
        const context = await activeContext(account.uid);
        return toSessionDto(session, context);
      } catch (error) {
        await safeDeleteAccount(provider, account.uid);
        throw error;
      }
    },

    async logout(user) {
      await provider.revokeTokens(user.firebaseUid);
      return { message: "Signed out." };
    },

    async requestPasswordReset(input) {
      const data = input ?? {};
      const email = normalizeEmail(data.email);
      await provider.sendPasswordReset(email);
      return { message: RESET_MESSAGE };
    },

    async me(user) {
      return toCurrentUser(user);
    },
  };
}
