import { PGlite } from "@electric-sql/pglite";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import type { Database } from "@/src/repository/db/connection";

export interface TestDatabase {
  db: Database;
  /** Empties the tables and restarts the ids from 1. */
  clear(): Promise<void>;
  close(): Promise<void>;
}

/** Starts an embedded Postgres in memory and applies the real migrations. */
export async function createTestDatabase(): Promise<TestDatabase> {
  const client = new PGlite({ extensions: { pg_trgm } });
  const db = drizzle(client);
  await migrate(db, { migrationsFolder: "db/migrations" });
  return {
    db,
    clear: async () => {
      await db.execute(sql`truncate books, orders, order_items restart identity`);
    },
    close: () => client.close(),
  };
}
