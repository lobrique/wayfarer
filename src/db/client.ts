import "server-only";
import { mkdir } from "node:fs/promises";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "./schema";

/** Either driver. Transactions work on both: `db.transaction(async (tx) => ...)`. */
export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

export interface DbConnection {
  db: Db;
  migrate(): Promise<void>;
  close(): Promise<void>;
}

const MIGRATIONS_FOLDER = "./drizzle";
const PGLITE_PREFIX = "pglite:";

export function databaseUrl(env: NodeJS.ProcessEnv = process.env): string {
  if (env.DATABASE_URL) return env.DATABASE_URL;
  if (env.NODE_ENV === "production") {
    throw new Error("DATABASE_URL is not set. Production needs a Postgres connection string.");
  }
  return `${PGLITE_PREFIX}.data/dev`;
}

export function isInProcess(url: string): boolean {
  return url.startsWith(PGLITE_PREFIX);
}

/** Opens `postgres://...` with node-postgres, or `pglite:<directory>` in-process. */
export async function connect(url: string): Promise<DbConnection> {
  if (isInProcess(url)) {
    const dataDir = url.slice(PGLITE_PREFIX.length);
    const isMemory = dataDir.startsWith("memory://");
    if (!isMemory) await mkdir(dataDir, { recursive: true });
    const [{ PGlite }, { drizzle }, { migrate }] = await Promise.all([
      import("@electric-sql/pglite"),
      import("drizzle-orm/pglite"),
      import("drizzle-orm/pglite/migrator"),
    ]);
    const client = new PGlite(dataDir);
    const db = drizzle(client, { schema });
    return {
      db,
      migrate: () => migrate(db, { migrationsFolder: MIGRATIONS_FOLDER }),
      close: () => client.close(),
    };
  }

  const [{ Pool }, { drizzle }, { migrate }, { attachDatabasePool }] = await Promise.all([
    import("pg"),
    import("drizzle-orm/node-postgres"),
    import("drizzle-orm/node-postgres/migrator"),
    import("@vercel/functions"),
  ]);
  const pool = new Pool({ connectionString: url, max: 5, idleTimeoutMillis: 5_000 });
  pool.on("error", (error) => console.error("Idle Postgres connection failed", error));
  // Lets Vercel close idle connections before it suspends a function.
  attachDatabasePool(pool);
  const db = drizzle(pool, { schema });
  return {
    db,
    migrate: () => migrate(db, { migrationsFolder: MIGRATIONS_FOLDER }),
    close: () => pool.end(),
  };
}

// Kept on globalThis so dev reloads reuse one connection: PGlite allows only one per directory.
const globalForDb = globalThis as typeof globalThis & { wayfarerDb?: Promise<Db> };

async function open(): Promise<Db> {
  const url = databaseUrl();
  const connection = await connect(url);
  if (isInProcess(url)) await connection.migrate();
  return connection.db;
}

/** The app's database. An in-process database is migrated on first use. */
export function getDb(): Promise<Db> {
  globalForDb.wayfarerDb ??= open().catch((error: unknown) => {
    globalForDb.wayfarerDb = undefined;
    throw error;
  });
  return globalForDb.wayfarerDb;
}
