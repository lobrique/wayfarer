import "server-only";
import { eq } from "drizzle-orm";
import type { Db } from "@/db/client";
import { factionsReputation, inventoryItems, npcs, players, scenes, worlds } from "@/db/schema";
import type { WorldFixture } from "./pells-landing";

/** Adds the fixture world, replacing an earlier copy. Other worlds are not touched. */
export async function insertWorldFixture(db: Db, fixture: WorldFixture): Promise<void> {
  await db.transaction(async (tx) => {
    await tx.delete(worlds).where(eq(worlds.id, fixture.world.id));
    await tx.insert(worlds).values(fixture.world);
    await tx.insert(players).values(fixture.player);
    await tx.insert(npcs).values(fixture.npcs);
    await tx.insert(inventoryItems).values(fixture.inventory);
    await tx.insert(factionsReputation).values(fixture.factions);
    await tx.insert(scenes).values(fixture.scenes);
  });
}
