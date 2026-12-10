import assert from "node:assert/strict";
import test from "node:test";
import {
  createIdentityToolkitClient,
  IdentityToolkitError,
} from "../src/auth/identity_toolkit.js";

function fakeFetch(response) {
  const calls = [];
  return {
    calls,
    fetch: async (url, options) => {
      calls.push({ url, options });
      return {
        ok: response.ok ?? true,
        status: response.status ?? 200,
        async json() {
          return response.body ?? {};
        },
      };
    },
  };
}

test("sign-in posts email and password to Identity Toolkit with the API key", async () => {
  const { calls, fetch } = fakeFetch({
    body: {
      idToken: "id-token",
      localId: "uid-1",
      refreshToken: "refresh",
      expiresIn: "3600",
    },
  });
  const client = createIdentityToolkitClient({
    apiKey: "api-key",
    fetchImpl: fetch,
  });

  const session = await client.signInWithPassword("user@example.com", "secret");

  assert.deepEqual(session, {
    idToken: "id-token",
    uid: "uid-1",
    refreshToken: "refresh",
    expiresIn: 3600,
  });
  assert.match(calls[0].url, /accounts:signInWithPassword\?key=api-key$/);
  assert.deepEqual(JSON.parse(calls[0].options.body), {
    email: "user@example.com",
    password: "secret",
    returnSecureToken: true,
  });
});

test("password reset posts an OOB code request", async () => {
  const { calls, fetch } = fakeFetch({ body: {} });
  const client = createIdentityToolkitClient({
    apiKey: "api-key",
    fetchImpl: fetch,
  });

  await client.sendPasswordResetEmail("user@example.com");

  assert.match(calls[0].url, /accounts:sendOobCode\?key=api-key$/);
  assert.deepEqual(JSON.parse(calls[0].options.body), {
    requestType: "PASSWORD_RESET",
    email: "user@example.com",
  });
});

test("identity errors surface the Firebase code and status", async () => {
  const { fetch } = fakeFetch({
    ok: false,
    status: 400,
    body: { error: { message: "EMAIL_NOT_FOUND" } },
  });
  const client = createIdentityToolkitClient({
    apiKey: "api-key",
    fetchImpl: fetch,
  });

  await assert.rejects(
    () => client.signInWithPassword("missing@example.com", "secret"),
    (error) =>
      error instanceof IdentityToolkitError &&
      error.code === "EMAIL_NOT_FOUND" &&
      error.status === 400,
  );
});

test("an API key is required", () => {
  assert.throws(
    () => createIdentityToolkitClient({ apiKey: "" }),
    /FIREBASE_API_KEY/,
  );
});
