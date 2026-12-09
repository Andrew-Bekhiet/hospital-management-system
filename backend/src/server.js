import { createApp } from "./app.js";
import { loadConfig } from "./config/env.js";
import { createPool } from "./db/pool.js";
import { AppError } from "./middleware/error_handler.js";

const config = loadConfig();

if (config.authMode !== "dev") {
  throw new AppError(
    500,
    "Firebase Admin verifier is not wired yet (HOS-12). Set AUTH_MODE=dev for local development.",
  );
}

const pool = createPool(config.databaseUrl);
const app = createApp({ db: pool, timeZone: config.hospitalTimezone });

app.listen(config.port, () => {
  console.log(`HMS API listening on http://localhost:${config.port}/api/v1`);
});
