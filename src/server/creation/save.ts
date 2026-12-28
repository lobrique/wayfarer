import "server-only";
import { eq } from "drizzle-orm";
import type { CreateWorldRequest } from "@/contracts";
import { emptyStateDiff } from "@/contracts/server";
import type { Db } from "@/db/client";
import { factionsReputation, inventoryItems, npcs, players, scenes, worlds } from "@/db/schema";
import type { NewWorld } from "./generate";

/** The world an earlier attempt at this request made, if there is one. */
export async function findCreatedWorld(requestId: string, db: Db): Promise<string | null> {
  const scene = await db.query.scenes.findFirst({
    columns: { worldId: true },
    where: eq(scenes.requestId, requestId),
  });
  return scene?.worldId ?? null;
}

/**
 * Saves a new world and its opening scene in one transaction and returns its id.
 * If another server saved the same request first, this copy rolls back on the
 * unique request id and the saved world's id is returned.
 */
export async function saveWorld(
  request: CreateWorldRequest,
  { world, opening }: NewWorld,
  db: Db,
): Promise<string> {
  try {
    return await db.transaction(async (tx) => {
      const [row] = await tx
        .insert(worlds)
        .values({
          title: world.title,
          preset: request.preset,
          genre: world.genre,
          ...request.settings,
          worldBible: world.bible,
          currentLocation: world.currentLocation,
          currentTimeLabel: world.currentTimeLabel,
        })
        .returning({ id: worlds.id });
      const worldId = row!.id;
      const inWorld = <T>(entry: T) => ({ ...entry, worldId });

      await tx
        .insert(players)
        .values(inWorld({ ...request.player, currentStatus: world.playerStatus }));
      await tx.insert(npcs).values(world.npcs.map(inWorld));
      await tx.insert(inventoryItems).values(world.inventory.map(inWorld));
      await tx.insert(factionsReputation).values(world.factions.map(inWorld));
      await tx.insert(scenes).values({
        worldId,
        turnNumber: 0,
        requestId: request.requestId,
        narrativeText: opening.narrativeText,
        choices: opening.choices,
        stateDiff: emptyStateDiff(),
        modelUsed: opening.modelId,
      });
      return worldId;
    });
  } catch (error) {
    const existing = await findCreatedWorld(request.requestId, db).catch(() => null);
    if (existing) return existing;
    throw error;
  }
}
