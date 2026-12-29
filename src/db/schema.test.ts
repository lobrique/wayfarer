import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { insertWorldFixture } from "@/fixtures/insert";
import { pellsLanding } from "@/fixtures/pells-landing";
import { createTestDb } from "@/test/db";
import { databaseUrl, type DbConnection } from "./client";
import * as schema from "./schema";

const { world, npcs, scenes } = pellsLanding;
const uniqueViolation = { cause: { code: "23505" } };
const checkViolation = { cause: { code: "23514" } };

describe("schema", () => {
  let connection: DbConnection;

  beforeAll(async () => {
    connection = await createTestDb();
  });
  afterAll(() => connection.close());
  beforeEach(() => insertWorldFixture(connection.db, pellsLanding));

  it("migrates twice without error", async () => {
    await expect(connection.migrate()).resolves.toBeUndefined();
  });

  it("stores and returns every fixture row unchanged", async () => {
    const { db } = connection;
    expect(await db.select().from(schema.worlds)).toEqual([world]);
    expect(await db.select().from(schema.npcs)).toEqual(npcs);
    expect(await db.select().from(schema.scenes).orderBy(schema.scenes.turnNumber)).toEqual(scenes);
  });

  it("refuses a second scene for the same turn", async () => {
    const duplicate = {
      ...scenes[5]!,
      id: crypto.randomUUID(),
      requestId: crypto.randomUUID(),
    };
    await expect(connection.db.insert(schema.scenes).values(duplicate)).rejects.toMatchObject(
      uniqueViolation,
    );
  });

  it("refuses a repeated request id on a later turn", async () => {
    const replay = { ...scenes[5]!, id: crypto.randomUUID(), turnNumber: 6 };
    await expect(connection.db.insert(schema.scenes).values(replay)).rejects.toMatchObject(
      uniqueViolation,
    );
  });

  it("treats NPC names as the same regardless of case", async () => {
    const twin = { ...npcs[0]!, id: crypto.randomUUID(), name: npcs[0]!.name.toUpperCase() };
    await expect(connection.db.insert(schema.npcs).values(twin)).rejects.toMatchObject(
      uniqueViolation,
    );
  });

  it("requires a turn after the opening to carry state for undo", async () => {
    const noUndo = {
      ...scenes[5]!,
      id: crypto.randomUUID(),
      requestId: crypto.randomUUID(),
      turnNumber: 6,
      stateBefore: null,
    };
    await expect(connection.db.insert(schema.scenes).values(noUndo)).rejects.toMatchObject(
      checkViolation,
    );
  });

  it("requires a reason when a world ends", async () => {
    const end = (values: Partial<schema.WorldRow>) =>
      connection.db.update(schema.worlds).set(values).where(eq(schema.worlds.id, world.id));
    await expect(end({ endedAt: new Date() })).rejects.toMatchObject(checkViolation);
    await end({ endedAt: new Date(), endedReason: "Drowned below the sluice." });
  });

  it("deletes everything that belongs to a world with it", async () => {
    const { db } = connection;
    await db.delete(schema.worlds).where(eq(schema.worlds.id, world.id));
    for (const table of [
      schema.characters,
      schema.characterTraits,
      schema.npcs,
      schema.inventoryItems,
      schema.factionsReputation,
      schema.scenes,
    ]) {
      expect(await db.$count(table)).toBe(0);
    }
  });
});

describe("databaseUrl", () => {
  it("falls back to an in-process database only outside production", () => {
    expect(databaseUrl({ NODE_ENV: "development" })).toBe("pglite:.data/dev");
    expect(() => databaseUrl({ NODE_ENV: "production" })).toThrow("DATABASE_URL");
  });
});
