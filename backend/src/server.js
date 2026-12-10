import { createApp } from "./app.js";
import { createAuthProvider } from "./auth/provider_factory.js";
import { loadConfig } from "./config/env.js";
import { createPool } from "./db/pool.js";

const config = loadConfig();
const authProvider = createAuthProvider(config);
const pool = createPool(config.databaseUrl);
const app = createApp({
  db: pool,
  authProvider,
  timeZone: config.hospitalTimezone,
});

app.listen(config.port, () => {
  const mode = config.authMode === "firebase" ? "Firebase" : "dev tokens";
  console.log(
    `HMS API listening on http://localhost:${config.port}/api/v1 (${mode} auth)`,
  );
});
