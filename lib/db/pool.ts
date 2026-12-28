import { Pool, type PoolClient } from "pg";
let pool: Pool | undefined;
export function database() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw Error("Missing database settings");
  if (!pool) {
    pool = new Pool({
      connectionString,
      max: 4,
      connectionTimeoutMillis: 5000,
      idleTimeoutMillis: 10000,
      allowExitOnIdle: true,
    });
    pool.on("error", () => console.error("Idle database connection lost"));
  }
  return pool;
}

export async function transaction<T>(run: (client: PoolClient) => Promise<T>) {
  const client = await database().connect();
  let discard = false;
  try {
    await client.query("BEGIN ISOLATION LEVEL READ COMMITTED");
    await client.query("SET LOCAL statement_timeout = '5s'");
    const value = await run(client);
    await client.query("COMMIT");
    return value;
  } catch (error) {
    try {
      await client.query("ROLLBACK");
    } catch {
      discard = true;
    }
    throw error;
  } finally {
    client.release(discard);
  }
}
