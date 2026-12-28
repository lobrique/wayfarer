import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { drawerDataSchema, libraryDataSchema, playDataSchema } from "@/contracts";
import { emptyStateDiff } from "@/contracts/server";
import type { DbConnection } from "@/db/client";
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
    const library = await loadLibrary(db);
    const play = await loadPlayData(worldId, db);
    const drawer = await loadDrawerData(worldId, db);
    expect(libraryDataSchema.parse(library)).toEqual(library);
    expect(playDataSchema.parse(play)).toEqual(play);
    expect(drawerDataSchema.parse(drawer)).toEqual(drawer);
  });

  it("never contains the hidden plot or a secret fact", async () => {
    const { db } = connection;
    const sent = JSON.stringify([
      await loadLibrary(db),
      await loadPlayData(worldId, db),
      await loadDrawerData(worldId, db),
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
    const latest = await loadScenes(worldId, { limit: 2 }, connection.db);
    expect(latest.scenes.map((scene) => scene.turnNumber)).toEqual([4, 5]);
    expect(latest.hasEarlier).toBe(true);
    const first = await loadScenes(worldId, { before: 2, limit: 2 }, connection.db);
    expect(first.scenes.map((scene) => scene.turnNumber)).toEqual([0, 1]);
    expect(first.hasEarlier).toBe(false);
  });

  it("returns null for a world that does not exist", async () => {
    const missing = crypto.randomUUID();
    expect(await loadPlayData(missing, connection.db)).toBeNull();
    expect(await loadDrawerData(missing, connection.db)).toBeNull();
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
