import { expect, it } from "vitest";
import { insertWorldFixture } from "@/fixtures/insert";
import { loadDrawerData } from "@/server/world-data/load";
import { createTestDb } from "@/test/db";
import { copyWorldFixture } from "./copy";
import { pellsLanding } from "./pells-landing";

it("a copy lives beside the original", async () => {
  const connection = await createTestDb();
  const copy = copyWorldFixture(pellsLanding, 7, "Copy");
  await insertWorldFixture(connection.db, pellsLanding);
  await insertWorldFixture(connection.db, copy);

  const original = await loadDrawerData(pellsLanding.world.id, "primary", connection.db);
  const copied = await loadDrawerData(copy.world.id, "primary", connection.db);
  expect(copied!.world.title).toBe("Copy");
  expect(copied!.npcs.map((npc) => npc.name)).toEqual(original!.npcs.map((npc) => npc.name));
  expect(copied!.npcs[0]!.id).not.toBe(original!.npcs[0]!.id);
  expect(JSON.stringify(copy)).not.toContain(pellsLanding.npcs[0]!.id);
  await connection.close();
});
