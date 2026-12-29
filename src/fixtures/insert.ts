import { eq } from "drizzle-orm";
import type { Db } from "@/db/client";
import {
  characterTraits,
  characters,
  factionsReputation,
  inventoryItems,
  npcs,
  scenes,
  worlds,
} from "@/db/schema";
import type { WorldFixture } from "./pells-landing";

export async function insertWorldFixture(db: Db, fixture: WorldFixture): Promise<void> {
  await db.transaction(async (tx) => {
    await tx.delete(worlds).where(eq(worlds.id, fixture.world.id));
    await tx.insert(worlds).values(fixture.world);
    await tx.insert(characters).values(fixture.character);
    if (fixture.characterTraits.length > 0) {
      await tx.insert(characterTraits).values(fixture.characterTraits);
    }
    await tx.insert(npcs).values(fixture.npcs);
    await tx.insert(inventoryItems).values(fixture.inventory);
    await tx.insert(factionsReputation).values(fixture.factions);
    await tx.insert(scenes).values(fixture.scenes);
  });
}
