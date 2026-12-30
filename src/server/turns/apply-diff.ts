import "server-only";
import { eq } from "drizzle-orm";
import type { StateDiff } from "@/contracts/server";
import type { Db } from "@/db/client";
import {
  factionsReputation,
  inventoryItems,
  npcs,
  characters,
  worlds,
  type FactionRow,
  type InventoryItemRow,
  type NpcRow,
} from "@/db/schema";
import type { LoveInterestMode } from "@/contracts";
import { applyCoinDelta } from "@/server/characters/coin";
import { prepareNpcForInsert } from "@/server/world-data/prepare-npc-row";
import { findByName } from "./names";
import { normalizeStateDiffEnding } from "./normalize-ending";
import { resolveNpcRenameName } from "./resolve-npc-rename";
import { applyScoreDelta } from "./scores";

export interface ApplyDiffResult {
  /** Set when the world row should end. */
  ending: { reason: string } | null;
  /** Stored diff, with relationship and reputation deltas clamped to what was applied. */
  storedDiff: StateDiff;
}

type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

/**
 * Applies one turn's extracted diff. Mutates rows in `tx` only. Caller updates
 * `worlds.turn_count`, inserts the scene and handles rolling-summary edits.
 */
export async function applyStateDiff(
  tx: Tx,
  worldId: string,
  characterId: string,
  snapshot: {
    npcs: NpcRow[];
    inventory: InventoryItemRow[];
    factions: FactionRow[];
  },
  diff: StateDiff,
  loveInterestMode: LoveInterestMode,
): Promise<ApplyDiffResult> {
  const storedDiff: StateDiff = structuredClone(diff);

  if (diff.location) {
    await tx.update(worlds).set({ currentLocation: diff.location }).where(eq(worlds.id, worldId));
  }
  if (diff.timeLabel) {
    await tx.update(worlds).set({ currentTimeLabel: diff.timeLabel }).where(eq(worlds.id, worldId));
  }
  if (diff.playerStatus) {
    await tx
      .update(characters)
      .set({ currentStatus: diff.playerStatus })
      .where(eq(characters.id, characterId));
  }

  if (diff.coinDelta !== undefined) {
    const [character] = await tx
      .select({ coinBalance: characters.coinBalance })
      .from(characters)
      .where(eq(characters.id, characterId));
    if (character) {
      const { balance, applied } = applyCoinDelta(character.coinBalance, diff.coinDelta);
      storedDiff.coinDelta = applied;
      if (applied !== 0) {
        await tx
          .update(characters)
          .set({ coinBalance: balance })
          .where(eq(characters.id, characterId));
      }
    }
  }

  let npcRows = [...snapshot.npcs];
  for (const added of diff.npcsAdded) {
    const prepared = prepareNpcForInsert(
      added,
      npcRows.map((npc) => ({
        colorIndex: npc.colorIndex,
        isLoveInterest: npc.isLoveInterest,
      })),
      loveInterestMode,
    );
    const [row] = await tx
      .insert(npcs)
      .values({ worldId, ...prepared })
      .returning();
    npcRows.push(row!);
  }

  for (let index = 0; index < diff.npcsUpdated.length; index++) {
    const update = diff.npcsUpdated[index]!;
    const row = findByName(npcRows, (npc) => npc.name, update.name);
    if (!row) continue;
    const { score, applied } = applyScoreDelta(row.relationshipScore, update.relationshipDelta);
    /**
     * v1 affection sync: when trust moves for a love-interest NPC, affection moves the same
     * amount so romance-focused worlds stay coherent without extra model fields.
     */
    const affection = row.isLoveInterest
      ? applyScoreDelta(row.affectionScore, applied)
      : { score: row.affectionScore, applied: 0 };
    const jealousy = { score: row.jealousyScore, applied: 0 };

    const knownFacts = [...row.knownFacts];
    for (const fact of update.factsLearned) {
      if (!knownFacts.some((existing) => existing.text === fact.text)) knownFacts.push(fact);
    }

    const { appliedName, storedNewName } = resolveNpcRenameName(
      row.name,
      update.newName,
      npcRows,
      row.id,
    );
    storedDiff.npcsUpdated[index] = {
      ...update,
      relationshipDelta: applied,
      newName: storedNewName,
    };

    const [saved] = await tx
      .update(npcs)
      .set({
        name: appliedName,
        relationshipScore: score,
        relationshipLabel: update.relationshipLabel ?? row.relationshipLabel,
        lastInteraction: update.lastInteraction ?? row.lastInteraction,
        knownFacts,
        isActive: update.isActive ?? row.isActive,
        whoSummary: update.whoSummary ?? row.whoSummary,
        affectionScore: affection.score,
        jealousyScore: jealousy.score,
      })
      .where(eq(npcs.id, row.id))
      .returning();
    npcRows = npcRows.map((npc) => (npc.id === row.id ? saved! : npc));
  }

  let inventoryRows = [...snapshot.inventory];
  for (const gained of diff.itemsGained) {
    const existing = findByName(inventoryRows, (item) => item.name, gained.name);
    if (existing) {
      const [saved] = await tx
        .update(inventoryItems)
        .set({ quantity: existing.quantity + gained.quantity })
        .where(eq(inventoryItems.id, existing.id))
        .returning();
      inventoryRows = inventoryRows.map((item) => (item.id === existing.id ? saved! : item));
    } else {
      const [row] = await tx
        .insert(inventoryItems)
        .values({
          worldId,
          ...gained,
          isUsable: false,
          useEffect: null,
        })
        .returning();
      inventoryRows.push(row!);
    }
  }

  for (const lost of diff.itemsLost) {
    const row = findByName(inventoryRows, (item) => item.name, lost.name);
    if (!row) continue;
    const quantity = row.quantity - lost.quantity;
    if (quantity <= 0) {
      await tx.delete(inventoryItems).where(eq(inventoryItems.id, row.id));
      inventoryRows = inventoryRows.filter((item) => item.id !== row.id);
    } else {
      const [saved] = await tx
        .update(inventoryItems)
        .set({ quantity })
        .where(eq(inventoryItems.id, row.id))
        .returning();
      inventoryRows = inventoryRows.map((item) => (item.id === row.id ? saved! : item));
    }
  }

  let factionRows = [...snapshot.factions];
  for (const added of diff.factionsAdded) {
    const [row] = await tx
      .insert(factionsReputation)
      .values({ worldId, ...added })
      .returning();
    factionRows.push(row!);
  }

  for (let index = 0; index < diff.factionsUpdated.length; index++) {
    const update = diff.factionsUpdated[index]!;
    const row = findByName(factionRows, (faction) => faction.name, update.name);
    if (!row) continue;
    const { score, applied } = applyScoreDelta(row.score, update.scoreDelta);
    storedDiff.factionsUpdated[index] = { ...update, scoreDelta: applied };

    const [saved] = await tx
      .update(factionsReputation)
      .set({
        score,
        standingLabel: update.standingLabel ?? row.standingLabel,
        notes: update.notes ?? row.notes,
      })
      .where(eq(factionsReputation.id, row.id))
      .returning();
    factionRows = factionRows.map((faction) => (faction.id === row.id ? saved! : faction));
  }

  const ending = normalizeStateDiffEnding(diff.ending);
  storedDiff.ending = ending;
  if (ending) {
    await tx
      .update(worlds)
      .set({ endedAt: new Date(), endedReason: ending.reason })
      .where(eq(worlds.id, worldId));
  }

  return { ending, storedDiff };
}
