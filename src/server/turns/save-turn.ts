import "server-only";
import { eq } from "drizzle-orm";
import type { Choice, RollResult } from "@/contracts";
import type { StateDiff, WorldSnapshot } from "@/contracts/server";
import type { Db } from "@/db/client";
import {
  factionsReputation,
  inventoryItems,
  npcs,
  characters,
  scenes,
  worlds,
  type FactionRow,
  type InventoryItemRow,
  type NpcRow,
} from "@/db/schema";
import { ApiError } from "@/server/http/api-route";
import { assertPgUniqueViolation } from "@/server/worlds/title";
import { toScene, toWorldSummary } from "@/server/world-data/views";
import { syncNpcInScene } from "@/server/world-data/sync-npc-in-scene";
import { applyStateDiff } from "./apply-diff";
import { captureSnapshot } from "./snapshot";

export interface SaveTurnInput {
  worldId: string;
  characterId: string;
  requestId: string;
  turnNumber: number;
  userAction: string;
  roll: RollResult | null;
  narrativeText: string;
  choices: Choice[];
  stateDiff: StateDiff;
  stateBefore: WorldSnapshot;
  modelUsed: string;
  rollingSummaryAtStart: string;
  rollingSummaryNext: string | null;
  summaryChanged: boolean;
  fortunePointsAfter: number;
  lastTeaser: string;
  /** From scene outcome; synced to `npcs.in_scene` before commit. */
  npcsInScene: readonly string[];
}

/** Saves one completed turn in a single transaction. */
export async function saveTurn(input: SaveTurnInput, db: Db) {
  try {
    return await db.transaction(async (tx) => {
      const world = await tx.query.worlds.findFirst({ where: eq(worlds.id, input.worldId) });
      if (!world) throw new Error("world missing during save");
      if (world.turnCount + 1 !== input.turnNumber) {
        throw new ApiError("stale_turn", "That turn has passed.");
      }

      const [character, npcRows, inventory, factions] = await Promise.all([
        tx.query.characters.findFirst({ where: eq(characters.worldId, input.worldId) }),
        tx.query.npcs.findMany({ where: eq(npcs.worldId, input.worldId) }),
        tx.query.inventoryItems.findMany({ where: eq(inventoryItems.worldId, input.worldId) }),
        tx.query.factionsReputation.findMany({
          where: eq(factionsReputation.worldId, input.worldId),
        }),
      ]);
      if (!character) throw new Error("character missing during save");

      const { storedDiff } = await applyStateDiff(
        tx,
        input.worldId,
        character.id,
        {
          npcs: npcRows,
          inventory,
          factions,
        },
        input.stateDiff,
        world.loveInterestMode,
      );

      const npcRowsAfterDiff = await tx.query.npcs.findMany({
        where: eq(npcs.worldId, input.worldId),
      });
      await syncNpcInScene(tx, input.worldId, npcRowsAfterDiff, input.npcsInScene);

      if (input.summaryChanged && input.rollingSummaryNext !== null) {
        const [fresh] = await tx
          .select({ rollingSummary: worlds.rollingSummary })
          .from(worlds)
          .where(eq(worlds.id, input.worldId));
        if (fresh?.rollingSummary === input.rollingSummaryAtStart) {
          await tx
            .update(worlds)
            .set({ rollingSummary: input.rollingSummaryNext })
            .where(eq(worlds.id, input.worldId));
          storedDiff.rollingSummaryWritten = input.rollingSummaryNext;
        }
      }

      const playedAt = new Date();
      await tx
        .update(worlds)
        .set({
          turnCount: input.turnNumber,
          undoUsedThisTurn: false,
          lastPlayedAt: playedAt,
          lastTeaser: input.lastTeaser,
          recapCache: null,
        })
        .where(eq(worlds.id, input.worldId));

      await tx
        .update(characters)
        .set({ fortunePoints: input.fortunePointsAfter })
        .where(eq(characters.id, input.characterId));

      const [sceneRow] = await tx
        .insert(scenes)
        .values({
          worldId: input.worldId,
          turnNumber: input.turnNumber,
          requestId: input.requestId,
          userAction: input.userAction,
          rngResult: input.roll ?? undefined,
          narrativeText: input.narrativeText,
          choices: input.choices,
          stateDiff: storedDiff,
          stateBefore: input.stateBefore,
          modelUsed: input.modelUsed,
        })
        .returning();

      const savedWorld = await tx.query.worlds.findFirst({
        columns: { worldBible: false },
        where: eq(worlds.id, input.worldId),
      });
      return {
        scene: toScene(sceneRow!),
        world: toWorldSummary(savedWorld!),
        summaryChanged: input.summaryChanged,
      };
    });
  } catch (error) {
    const existing = await db.query.scenes.findFirst({
      where: eq(scenes.requestId, input.requestId),
    });
    if (existing) {
      const savedWorld = await db.query.worlds.findFirst({
        columns: { worldBible: false },
        where: eq(worlds.id, input.worldId),
      });
      return {
        scene: toScene(existing),
        world: toWorldSummary(savedWorld!),
        summaryChanged: false,
      };
    }
    assertPgUniqueViolation(error, "npcs_world_name_unique", () => {
      throw new ApiError("internal", "Something went wrong. Try again.", true);
    });
    throw error;
  }
}

export function buildStateBefore(
  world: Parameters<typeof captureSnapshot>[0],
  character: Parameters<typeof captureSnapshot>[1],
  npcs: NpcRow[],
  inventory: InventoryItemRow[],
  factions: FactionRow[],
): WorldSnapshot {
  return captureSnapshot(world, character, npcs, inventory, factions);
}
