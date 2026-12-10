import assert from "node:assert/strict";
import test from "node:test";
import { createDevAuthProvider } from "../src/auth/dev_provider.js";

test("dev login only accepts the configured password and a known user", async () => {
  const provider = createDevAuthProvider({ password: "dev-pass" });
  const user = { firebase_uid: "uid-1", email: "user@example.com" };

  await assert.rejects(
    () => provider.signIn({ email: user.email, password: "wrong", user }),
    (error) => error.status === 401,
  );
  await assert.rejects(
    () => provider.signIn({ email: user.email, password: "dev-pass" }),
    (error) => error.status === 401,
  );

  const session = await provider.signIn({
    email: user.email,
    password: "dev-pass",
    user,
  });
  assert.equal(session.accessToken, "dev:uid-1");
  assert.equal(session.expiresIn, null);
});

test("dev login is unavailable without DEV_AUTH_PASSWORD", async () => {
  const provider = createDevAuthProvider({ password: "" });

  await assert.rejects(
    () =>
      provider.signIn({
        email: "user@example.com",
        password: "anything",
        user: { firebase_uid: "uid-1" },
      }),
    (error) => error.status === 503,
  );
});

test("revoked dev tokens stay invalid until the account is re-enabled", async () => {
  const provider = createDevAuthProvider({ password: "dev-pass" });

  assert.deepEqual(await provider.verifyToken("dev:uid-1"), { uid: "uid-1" });

  await provider.revokeTokens("uid-1");
  await assert.rejects(
    () => provider.verifyToken("dev:uid-1"),
    (error) => error.status === 401,
  );

  await provider.setAccountDisabled("uid-1", false);
  assert.deepEqual(await provider.verifyToken("dev:uid-1"), { uid: "uid-1" });
});

test("startSession issues a token for an account that was just created", async () => {
  const provider = createDevAuthProvider({ password: "dev-pass" });

  const session = await provider.startSession({
    uid: "dev-new",
    email: "new@example.com",
  });

  assert.equal(session.accessToken, "dev:dev-new");
  assert.deepEqual(session.claims, {
    uid: "dev-new",
    email: "new@example.com",
  });
});

test("dev tokens require the dev prefix", async () => {
  const provider = createDevAuthProvider({ password: "dev-pass" });

  await assert.rejects(
    () => provider.verifyToken("token"),
    (error) => error.status === 401,
  );
  await assert.rejects(
    () => provider.verifyToken("dev:"),
    (error) => error.status === 401,
  );
});
