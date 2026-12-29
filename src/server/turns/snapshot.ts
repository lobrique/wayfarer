import "server-only";
import type { WorldSnapshot } from "@/contracts/server";
import type { CharacterRow, FactionRow, InventoryItemRow, NpcRow, WorldRow } from "@/db/schema";

/** Captures undo state from loaded rows. Settings and the World Bible are not included. */
export function captureSnapshot(
  world: WorldRow,
  character: CharacterRow,
  npcs: NpcRow[],
  inventory: InventoryItemRow[],
  factions: FactionRow[],
): WorldSnapshot {
  return {
    world: {
      currentLocation: world.currentLocation,
      currentTimeLabel: world.currentTimeLabel,
      rollingSummary: world.rollingSummary,
      turnCount: world.turnCount,
      endedAt: world.endedAt?.toISOString() ?? null,
      endedReason: world.endedReason,
    },
    player: {
      currentStatus: character.currentStatus,
      fortunePoints: character.fortunePoints,
      coinBalance: character.coinBalance,
    },
    npcs: npcs.map((npc) => ({
      id: npc.id,
      name: npc.name,
      role: npc.role,
      relationshipScore: npc.relationshipScore,
      relationshipLabel: npc.relationshipLabel,
      lastInteraction: npc.lastInteraction,
      knownFacts: npc.knownFacts,
      isActive: npc.isActive,
      coreTraits: npc.coreTraits,
      appearancePrompt: npc.appearancePrompt,
      referenceImageUrl: npc.referenceImageUrl,
      colorIndex: npc.colorIndex,
      whoSummary: npc.whoSummary,
      inScene: npc.inScene,
      isLoveInterest: npc.isLoveInterest,
      affectionScore: npc.affectionScore,
      jealousyScore: npc.jealousyScore,
      factionName: npc.factionName,
    })),
    inventory: inventory.map((item) => ({
      id: item.id,
      name: item.name,
      description: item.description,
      quantity: item.quantity,
      isKeyItem: item.isKeyItem,
      isUsable: item.isUsable,
      useEffect: item.useEffect,
    })),
    factions: factions.map((faction) => ({
      id: faction.id,
      name: faction.name,
      score: faction.score,
      standingLabel: faction.standingLabel,
      notes: faction.notes,
    })),
  };
}
