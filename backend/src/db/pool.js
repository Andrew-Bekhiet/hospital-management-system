import pg from "pg";

const { Pool } = pg;

export function createPool(databaseUrl) {
  if (!databaseUrl) {
    throw new Error("DATABASE_URL environment variable is required.");
  }
  return new Pool({ connectionString: databaseUrl });
}

export async function withTransaction(db, callback) {
  if (typeof db.connect !== "function") {
    return callback(db);
  }

  const client = await db.connect();
  try {
    await client.query("BEGIN");
    const result = await callback(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
