import "server-only";
import { and, eq, notInArray } from "drizzle-orm";
import type { WorldSnapshot } from "@/contracts/server";
import type { Db } from "@/db/client";
import { characters, factionsReputation, inventoryItems, npcs, worlds } from "@/db/schema";

type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

/**
 * Restores a world to a saved snapshot. When `restoreSummary` is false, the
 * rolling summary on the world row is left as it is.
 */
export async function restoreSnapshot(
  tx: Tx,
  worldId: string,
  characterId: string,
  snapshot: WorldSnapshot,
  restoreSummary: boolean,
): Promise<void> {
  await tx
    .update(worlds)
    .set({
      currentLocation: snapshot.world.currentLocation,
      currentTimeLabel: snapshot.world.currentTimeLabel,
      turnCount: snapshot.world.turnCount,
      endedAt: snapshot.world.endedAt ? new Date(snapshot.world.endedAt) : null,
      endedReason: snapshot.world.endedReason,
      ...(restoreSummary ? { rollingSummary: snapshot.world.rollingSummary } : {}),
    })
    .where(eq(worlds.id, worldId));

  await tx
    .update(characters)
    .set({
      currentStatus: snapshot.player.currentStatus,
      ...(snapshot.player.fortunePoints !== undefined
        ? { fortunePoints: snapshot.player.fortunePoints }
        : {}),
      ...(snapshot.player.coinBalance !== undefined
        ? { coinBalance: snapshot.player.coinBalance }
        : {}),
    })
    .where(eq(characters.id, characterId));

  const npcIds = snapshot.npcs.map((row) => row.id);
  if (npcIds.length === 0) {
    await tx.delete(npcs).where(eq(npcs.worldId, worldId));
  } else {
    await tx.delete(npcs).where(and(eq(npcs.worldId, worldId), notInArray(npcs.id, npcIds)));
    for (const row of snapshot.npcs) {
      await tx
        .insert(npcs)
        .values({ worldId, ...row })
        .onConflictDoUpdate({
          target: npcs.id,
          set: {
            name: row.name,
            role: row.role,
            relationshipScore: row.relationshipScore,
            relationshipLabel: row.relationshipLabel,
            lastInteraction: row.lastInteraction,
            knownFacts: row.knownFacts,
            isActive: row.isActive,
            coreTraits: row.coreTraits ?? null,
            appearancePrompt: row.appearancePrompt ?? null,
            referenceImageUrl: row.referenceImageUrl ?? null,
            colorIndex: row.colorIndex ?? 0,
            whoSummary: row.whoSummary ?? null,
            inScene: row.inScene ?? false,
            isLoveInterest: row.isLoveInterest ?? false,
            affectionScore: row.affectionScore ?? 0,
            jealousyScore: row.jealousyScore ?? 0,
            factionName: row.factionName ?? null,
          },
        });
    }
  }

  const itemIds = snapshot.inventory.map((row) => row.id);
  if (itemIds.length === 0) {
    await tx.delete(inventoryItems).where(eq(inventoryItems.worldId, worldId));
  } else {
    await tx
      .delete(inventoryItems)
      .where(and(eq(inventoryItems.worldId, worldId), notInArray(inventoryItems.id, itemIds)));
    for (const row of snapshot.inventory) {
      await tx
        .insert(inventoryItems)
        .values({ worldId, ...row })
        .onConflictDoUpdate({
          target: inventoryItems.id,
          set: {
            name: row.name,
            description: row.description,
            quantity: row.quantity,
            isKeyItem: row.isKeyItem,
            isUsable: row.isUsable ?? false,
            useEffect: row.useEffect ?? null,
          },
        });
    }
  }

  const factionIds = snapshot.factions.map((row) => row.id);
  if (factionIds.length === 0) {
    await tx.delete(factionsReputation).where(eq(factionsReputation.worldId, worldId));
  } else {
    await tx
      .delete(factionsReputation)
      .where(
        and(eq(factionsReputation.worldId, worldId), notInArray(factionsReputation.id, factionIds)),
      );
    for (const row of snapshot.factions) {
      await tx
        .insert(factionsReputation)
        .values({ worldId, ...row })
        .onConflictDoUpdate({
          target: factionsReputation.id,
          set: {
            name: row.name,
            score: row.score,
            standingLabel: row.standingLabel,
            notes: row.notes,
          },
        });
    }
  }
}
