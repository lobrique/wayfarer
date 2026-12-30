import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { drawerDataSchema, libraryDataSchema, playDataSchema } from "@/contracts";
import { emptyStateDiff } from "@/contracts/server";
import type { DbConnection } from "@/db/client";
import { copyWorldFixture } from "@/fixtures/copy";
import { insertWorldFixture } from "@/fixtures/insert";
import { pellsLanding } from "@/fixtures/pells-landing";
import { createTestDb } from "@/test/db";
import { loadDrawerData, loadLibrary, loadPlayData, loadScenes } from "./load";
import { toStateChanges } from "./views";

const worldId = pellsLanding.world.id;

describe("client-facing world data", () => {
  let connection: DbConnection;

  beforeAll(async () => {
    connection = await createTestDb();
    await insertWorldFixture(connection.db, pellsLanding);
  });
  afterAll(() => connection.close());

  it("matches its contracts exactly", async () => {
    const { db } = connection;
    const library = await loadLibrary("primary", db);
    const play = await loadPlayData(worldId, "primary", db);
    const drawer = await loadDrawerData(worldId, "primary", db);
    expect(libraryDataSchema.parse(library)).toEqual(library);
    expect(library.worlds[0]?.characterName).toBe("Ines Corrow");
    expect(library.worlds[0]?.lastPlayedAt).toBeTruthy();
    expect(playDataSchema.parse(play)).toEqual(play);
    expect(drawerDataSchema.parse(drawer)).toEqual(drawer);
    expect(drawer!.npcs.map((npc) => npc.name).sort()).toEqual([
      "Dunstan Orr",
      "Mara Pell",
      "Sister Quill",
    ]);
  });

  it("never contains the hidden plot or a secret fact", async () => {
    const { db } = connection;
    const sent = JSON.stringify([
      await loadLibrary("primary", db),
      await loadPlayData(worldId, "primary", db),
      await loadDrawerData(worldId, "primary", db),
    ]);
    const plot = pellsLanding.world.worldBible.hiddenPlot!;
    const secrets = [
      plot.truth,
      plot.antagonist,
      ...plot.developments,
      ...plot.clues,
      ...pellsLanding.npcs.flatMap((npc) =>
        npc.knownFacts.filter((fact) => fact.isSecret).map((fact) => fact.text),
      ),
    ];
    expect(secrets.length).toBeGreaterThan(8);
    for (const secret of secrets) expect(sent).not.toContain(secret);
    expect(sent).toContain("You are a surveyor and can read a waterline.");
  });

  it("pages scenes backwards, oldest first", async () => {
    const latest = await loadScenes(worldId, "primary", { limit: 2 }, connection.db);
    expect(latest.scenes.map((scene) => scene.turnNumber)).toEqual([4, 5]);
    expect(latest.hasEarlier).toBe(true);
    const first = await loadScenes(worldId, "primary", { before: 2, limit: 2 }, connection.db);
    expect(first.scenes.map((scene) => scene.turnNumber)).toEqual([0, 1]);
    expect(first.hasEarlier).toBe(false);
  });

  it("returns null for a world that does not exist", async () => {
    const missing = crypto.randomUUID();
    expect(await loadPlayData(missing, "primary", connection.db)).toBeNull();
    expect(await loadDrawerData(missing, "primary", connection.db)).toBeNull();
  });

  it("hides a world that belongs to the other library", async () => {
    const partner = copyWorldFixture(pellsLanding, 3, "Partner library");
    partner.world.userId = "partner";
    await insertWorldFixture(connection.db, partner);
    const { db } = connection;

    expect((await loadLibrary("primary", db)).worlds.map((world) => world.id)).toEqual([worldId]);
    expect((await loadLibrary("partner", db)).worlds.map((world) => world.title)).toEqual([
      "Partner library",
    ]);
    expect(await loadPlayData(partner.world.id, "primary", db)).toBeNull();
    expect(await loadDrawerData(partner.world.id, "primary", db)).toBeNull();
    expect(await loadScenes(partner.world.id, "primary", {}, db)).toEqual({
      scenes: [],
      hasEarlier: false,
    });
    expect(await loadPlayData(worldId, "partner", db)).toBeNull();
  });
});

describe("library sort", () => {
  let connection: DbConnection;

  beforeAll(async () => {
    connection = await createTestDb();
    const older = copyWorldFixture(pellsLanding, 4, "Older tale");
    older.world.lastPlayedAt = new Date("2010-01-01T00:00:00.000Z");
    older.world.updatedAt = older.world.lastPlayedAt;
    const seeded = copyWorldFixture(pellsLanding, 5, "Middle tale");
    seeded.world.lastPlayedAt = new Date("2020-06-01T00:00:00.000Z");
    seeded.world.updatedAt = seeded.world.lastPlayedAt;
    const newer = copyWorldFixture(pellsLanding, 6, "Newer tale");
    newer.world.lastPlayedAt = new Date("2030-06-01T00:00:00.000Z");
    newer.world.updatedAt = newer.world.lastPlayedAt;
    const { db } = connection;
    await insertWorldFixture(db, older);
    await insertWorldFixture(db, seeded);
    await insertWorldFixture(db, newer);
  });
  afterAll(() => connection.close());

  it("lists worlds by most recently played first", async () => {
    const titles = (await loadLibrary("primary", connection.db)).worlds.map((world) => world.title);
    expect(titles).toEqual(["Newer tale", "Middle tale", "Older tale"]);
  });
});

describe("toStateChanges", () => {
  it("shows a renamed NPC under the new name and skips changes the player cannot see", () => {
    const update = {
      name: "The hooded stranger",
      newName: "Tam Pell",
      relationshipLabel: null,
      lastInteraction: null,
      factsLearned: [{ text: "Faked his own death.", isSecret: true }],
      isActive: null,
    };
    expect(
      toStateChanges({
        ...emptyStateDiff(),
        npcsUpdated: [
          { ...update, relationshipDelta: -1 },
          { ...update, relationshipDelta: 0 },
        ],
      }),
    ).toEqual([{ kind: "relationship", name: "Tam Pell", delta: -1, label: null }]);
  });
});
