import "dotenv/config";

function readAuthMode() {
  const mode = process.env.AUTH_MODE ?? "dev";
  if (mode !== "dev" && mode !== "firebase") {
    throw new Error("AUTH_MODE must be either dev or firebase.");
  }
  return mode;
}

function readFirebaseConfig() {
  return {
    projectId: process.env.FIREBASE_PROJECT_ID ?? "",
    clientEmail: process.env.FIREBASE_CLIENT_EMAIL ?? "",
    privateKey: (process.env.FIREBASE_PRIVATE_KEY ?? "").replace(/\\n/g, "\n"),
    apiKey: process.env.FIREBASE_API_KEY ?? "",
    authBaseUrl: process.env.FIREBASE_AUTH_BASE_URL ?? "",
  };
}

export function loadConfig() {
  return {
    port: Number(process.env.PORT ?? 8000),
    databaseUrl: process.env.DATABASE_URL ?? "",
    hospitalTimezone: process.env.HOSPITAL_TIMEZONE ?? "Africa/Cairo",
    authMode: readAuthMode(),
    devAuthPassword: process.env.DEV_AUTH_PASSWORD ?? "",
    firebase: readFirebaseConfig(),
  };
}
