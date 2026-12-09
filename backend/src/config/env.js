import "dotenv/config";

export function loadConfig() {
  return {
    port: Number(process.env.PORT ?? 8000),
    databaseUrl: process.env.DATABASE_URL ?? "",
    hospitalTimezone: process.env.HOSPITAL_TIMEZONE ?? "Africa/Cairo",
    authMode: process.env.AUTH_MODE ?? "dev",
    firebaseProjectId: process.env.FIREBASE_PROJECT_ID ?? "",
    firebaseClientEmail: process.env.FIREBASE_CLIENT_EMAIL ?? "",
    firebasePrivateKey: process.env.FIREBASE_PRIVATE_KEY ?? "",
    firebaseStorageBucket: process.env.FIREBASE_STORAGE_BUCKET ?? "",
  };
}
