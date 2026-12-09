import { createApp } from "./app.js";
import { loadConfig } from "./config/env.js";
import { createPool } from "./db/pool.js";
import { AppError } from "./middleware/error_handler.js";
import { createFirebaseStorage } from "./storage/firebase_storage.js";

const config = loadConfig();

if (config.authMode !== "dev") {
  throw new AppError(
    500,
    "Firebase Admin verifier is not wired yet (HOS-12). Set AUTH_MODE=dev for local development.",
  );
}

const pool = createPool(config.databaseUrl);
const storage = config.firebaseStorageBucket
  ? createFirebaseStorage({
      bucketName: config.firebaseStorageBucket,
      projectId: config.firebaseProjectId,
      clientEmail: config.firebaseClientEmail,
      privateKey: config.firebasePrivateKey,
    })
  : null;
const app = createApp({
  db: pool,
  storage,
  timeZone: config.hospitalTimezone,
});

app.listen(config.port, () => {
  console.log(`HMS API listening on http://localhost:${config.port}/api/v1`);
});
