export class IdentityToolkitError extends Error {
  constructor(code, status) {
    super(code);
    this.name = "IdentityToolkitError";
    this.code = code;
    this.status = status;
  }
}

const DEFAULT_BASE_URL = "https://identitytoolkit.googleapis.com";

function joinUrl(baseUrl, path) {
  return `${baseUrl.replace(/\/+$/, "")}/v1/${path}`;
}

async function readJson(response) {
  try {
    return await response.json();
  } catch {
    return {};
  }
}

export function createIdentityToolkitClient({
  apiKey,
  baseUrl = DEFAULT_BASE_URL,
  fetchImpl = fetch,
}) {
  if (!apiKey) {
    throw new Error(
      "FIREBASE_API_KEY is required when AUTH_MODE=firebase (or the Auth emulator is configured).",
    );
  }

  async function post(path, payload) {
    const url = `${joinUrl(baseUrl, path)}?key=${encodeURIComponent(apiKey)}`;
    let response;
    try {
      response = await fetchImpl(url, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
    } catch {
      throw new IdentityToolkitError("NETWORK_ERROR", 502);
    }

    const body = await readJson(response);
    if (!response.ok) {
      throw new IdentityToolkitError(
        body?.error?.message ?? "UNKNOWN_ERROR",
        response.status,
      );
    }
    return body;
  }

  return {
    async signInWithPassword(email, password) {
      const body = await post("accounts:signInWithPassword", {
        email,
        password,
        returnSecureToken: true,
      });
      if (!body.idToken || !body.localId) {
        throw new IdentityToolkitError("INVALID_RESPONSE", 502);
      }
      return {
        idToken: body.idToken,
        uid: body.localId,
        refreshToken: body.refreshToken ?? null,
        expiresIn: Number(body.expiresIn ?? 0),
      };
    },

    async sendPasswordResetEmail(email) {
      await post("accounts:sendOobCode", {
        requestType: "PASSWORD_RESET",
        email,
      });
    },
  };
}
