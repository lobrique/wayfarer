import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { RECAP_STALE_MS } from "@/contracts";
import { eq } from "drizzle-orm";
import type { DbConnection } from "@/db/client";
import { worlds } from "@/db/schema";
import { copyWorldFixture } from "@/fixtures/copy";
import { insertWorldFixture } from "@/fixtures/insert";
import { pellsLanding } from "@/fixtures/pells-landing";
import { createTestDb } from "@/test/db";
import { isStalePlayReopen, preparePlayRecap, recapCacheValid } from "./play-recap";

describe("stale play reopen", () => {
  it("is fresh at turn zero or when never opened before", () => {
    const now = new Date("2026-06-01T12:00:00.000Z");
    expect(isStalePlayReopen(null, 3, now)).toBe(false);
    expect(isStalePlayReopen(new Date("2026-06-01T10:00:00.000Z"), 0, now)).toBe(false);
  });

  it("is stale after thirty minutes away", () => {
    const now = new Date("2026-06-01T12:00:00.000Z");
    const opened = new Date(now.getTime() - RECAP_STALE_MS);
    expect(isStalePlayReopen(opened, 2, now)).toBe(true);
    expect(isStalePlayReopen(new Date(opened.getTime() + 1), 2, now)).toBe(false);
  });

  it("accepts recap cache only for the current turn count", () => {
    expect(recapCacheValid({ text: "You left off.", turnCount: 2 }, 2)).toBe(true);
    expect(recapCacheValid({ text: "You left off.", turnCount: 2 }, 3)).toBe(false);
    expect(recapCacheValid(null, 2)).toBe(false);
  });
});

describe("preparePlayRecap", () => {
  let connection: DbConnection;
  const fixture = copyWorldFixture(pellsLanding, 7, "Stale reopen recap");
  const worldId = fixture.world.id;

  beforeAll(async () => {
    connection = await createTestDb();
    fixture.world.lastOpenedAt = new Date("2010-01-01T00:00:00.000Z");
    fixture.world.recapCache = null;
    await insertWorldFixture(connection.db, fixture);
  });

  afterAll(() => connection.close());

  it("returns cached recap without calling the model", async () => {
    const db = connection.db;
    const world = await db.query.worlds.findFirst({ where: eq(worlds.id, worldId) });
    expect(world).toBeTruthy();
    await db
      .update(worlds)
      .set({
        recapCache: { text: "Cached while you were away.", turnCount: world!.turnCount },
        lastOpenedAt: new Date("2010-01-01T00:00:00.000Z"),
      })
      .where(eq(worlds.id, worldId));

    const fresh = await db.query.worlds.findFirst({ where: eq(worlds.id, worldId) });
    vi.stubEnv("MODEL_PROVIDER", "fake");
    const recap = await preparePlayRecap(
      fresh!,
      "primary",
      db,
      new Date("2030-01-01T00:00:00.000Z"),
    );
    expect(recap).toBe("Cached while you were away.");

    const after = await db.query.worlds.findFirst({ where: eq(worlds.id, worldId) });
    expect(after?.lastOpenedAt?.toISOString()).toBe("2030-01-01T00:00:00.000Z");
  });

  it("generates and stores a recap when the cache is missing", async () => {
    const db = connection.db;
    const world = await db.query.worlds.findFirst({ where: eq(worlds.id, worldId) });
    expect(world).toBeTruthy();
    await db
      .update(worlds)
      .set({ recapCache: null, lastOpenedAt: new Date("2010-01-01T00:00:00.000Z") })
      .where(eq(worlds.id, worldId));

    const fresh = await db.query.worlds.findFirst({ where: eq(worlds.id, worldId) });
    vi.stubEnv("MODEL_PROVIDER", "fake");
    const recap = await preparePlayRecap(
      fresh!,
      "primary",
      db,
      new Date("2031-01-01T00:00:00.000Z"),
    );
    expect(recap).toContain("Pell's Landing");

    const after = await db.query.worlds.findFirst({ where: eq(worlds.id, worldId) });
    expect(after?.recapCache?.turnCount).toBe(fresh!.turnCount);
    expect(after?.recapCache?.text).toBe(recap);
  });
});
