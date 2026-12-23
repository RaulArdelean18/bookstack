import { attachDatabasePool } from "@vercel/functions";
import { drizzle } from "drizzle-orm/node-postgres";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { Pool } from "pg";

/** Any Postgres database Drizzle can talk to. Tests use an embedded one. */
export type Database = PgDatabase<PgQueryResultHKT>;

/**
 * Opens a connection pool. Connections are made on the first query.
 *
 * @param url Postgres connection string
 * @returns the database, and a function that closes the pool
 */
export function connect(url: string): { db: Database; close: () => Promise<void> } {
  const pool = new Pool({ connectionString: url, max: 5, idleTimeoutMillis: 5000 });
  // On Vercel, closes idle connections before the server is paused. Does nothing elsewhere.
  attachDatabasePool(pool);
  // Without a listener, losing an idle connection would stop the process.
  pool.on("error", (error) => console.error("Idle database connection failed", error));
  return { db: drizzle(pool), close: () => pool.end() };
}
