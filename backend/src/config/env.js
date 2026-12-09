import "dotenv/config";

export function loadConfig() {
  return {
    port: Number(process.env.PORT ?? 8000),
    databaseUrl: process.env.DATABASE_URL ?? "",
    hospitalTimezone: process.env.HOSPITAL_TIMEZONE ?? "Africa/Cairo",
    authMode: process.env.AUTH_MODE ?? "dev",
  };
}
