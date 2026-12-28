import { randomUUID } from "node:crypto";
import { Client } from "pg";
import { connect, type DbConnection } from "@/db/client";

/**
 * A new, migrated, empty database. In-process by default. Set TEST_DATABASE_URL
 * to a server that may create databases to run the same tests on real Postgres.
 */
export async function createTestDb(): Promise<DbConnection> {
  const serverUrl = process.env.TEST_DATABASE_URL;
  if (!serverUrl) {
    const connection = await connect("pglite:memory://");
    await connection.migrate();
    return connection;
  }

  const name = `wayfarer_test_${randomUUID().replaceAll("-", "")}`;
  const admin = async (statement: string) => {
    const client = new Client({ connectionString: serverUrl });
    await client.connect();
    await client.query(statement);
    await client.end();
  };
  await admin(`create database ${name}`);
  const url = new URL(serverUrl);
  url.pathname = `/${name}`;
  const connection = await connect(url.href);
  await connection.migrate();
  return {
    ...connection,
    close: async () => {
      await connection.close();
      await admin(`drop database ${name}`);
    },
  };
}
