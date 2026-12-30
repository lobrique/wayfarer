import "server-only";
import type {
  DrawerData,
  Faction,
  InventoryItem,
  ModelUsageMeter,
  Npc,
  Character,
  Scene,
  StateChange,
  WorldSettings,
  WorldSummary,
} from "@/contracts";
import type { StateDiff } from "@/contracts/server";
import type {
  FactionRow,
  InventoryItemRow,
  NpcRow,
  CharacterRow,
  CharacterTraitRow,
  SceneRow,
  WorldRow,
} from "@/db/schema";
import { decodePronouns } from "@/server/characters/pronouns";
import { traitNamesFromRows } from "@/server/characters/traits";
import {
  type NpcPlayerKnowledge,
  playerVisibleKnownFactTexts,
} from "@/server/world-data/npc-player-known-facts";

// The only place database rows become client-facing types. Every field is copied
// by name so a new column stays on the server until someone adds it here.

/** A world row without the World Bible, so a view cannot leak it by accident. */
export type WorldRowForClient = Omit<WorldRow, "worldBible">;

export function toWorldSummary(row: WorldRowForClient): WorldSummary {
  return {
    id: row.id,
    title: row.title,
    preset: row.preset,
    genre: row.genre,
    currentLocation: row.currentLocation,
    currentTimeLabel: row.currentTimeLabel,
    turnCount: row.turnCount,
    ending:
      row.endedAt && row.endedReason !== null
        ? { endedAt: row.endedAt.toISOString(), reason: row.endedReason }
        : null,
    bannerSeed: row.bannerSeed,
    centralConflict: row.centralConflict,
    storyMode: row.storyMode,
    lastTeaser: row.lastTeaser,
    lastPlayedAt: row.lastPlayedAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export function toWorldSettings(row: WorldRowForClient): WorldSettings {
  return {
    tone: row.tone,
    toneCustom: row.toneCustom ?? null,
    readingLevel: row.readingLevel,
    structure: row.structure,
    consequences: row.consequences,
    turnLength: row.turnLength,
    turnLengthAdaptive: row.turnLengthAdaptive,
    rngFrequency: row.rngFrequency,
    tapToRoll: row.tapToRoll,
    modelUsageStop: row.modelUsageStop,
    mechanicsMode: row.mechanicsMode,
    storyMode: row.storyMode,
    heatLevel: row.heatLevel,
    romancePacing: row.romancePacing,
    loveInterestMode: row.loveInterestMode,
    playerRomancePairing: row.playerRomancePairing,
    npcRomancePairing: row.npcRomancePairing,
    twistRevealMode: row.twistRevealMode,
    twistRevealEarn: row.twistRevealEarn,
    twistRevealNote: row.twistRevealNote,
    magicTechLevel: row.magicTechLevel,
  };
}

export function toCharacter(row: CharacterRow, traitRows: readonly CharacterTraitRow[]): Character {
  return {
    id: row.id,
    name: row.name,
    bio: row.bio,
    pronouns: decodePronouns(row.pronouns),
    goal: row.goal,
    fear: row.fear,
    traits: traitNamesFromRows(traitRows),
    currentStatus: row.currentStatus,
    fortunePoints: row.fortunePoints,
    coinBalance: row.coinBalance,
  };
}

export function toNpc(row: NpcRow, knowledge?: NpcPlayerKnowledge): Npc {
  const knownFacts = knowledge
    ? playerVisibleKnownFactTexts(row.knownFacts, knowledge)
    : row.knownFacts.filter((fact) => !fact.isSecret).map((fact) => fact.text);
  return {
    id: row.id,
    name: row.name,
    role: row.role,
    relationshipScore: row.relationshipScore,
    relationshipLabel: row.relationshipLabel,
    lastInteraction: row.lastInteraction,
    knownFacts,
    isActive: row.isActive,
    coreTraits: row.coreTraits,
    appearancePrompt: row.appearancePrompt,
    referenceImageUrl: row.referenceImageUrl,
    colorIndex: row.colorIndex,
    whoSummary: row.whoSummary,
    inScene: row.inScene,
    isLoveInterest: row.isLoveInterest,
    affectionScore: row.affectionScore,
    jealousyScore: row.jealousyScore,
    factionName: row.factionName,
  };
}

export function toInventoryItem(row: InventoryItemRow): InventoryItem {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    quantity: row.quantity,
    isKeyItem: row.isKeyItem,
    isUsable: row.isUsable,
    useEffect: row.useEffect,
  };
}

export function toFaction(row: FactionRow): Faction {
  return {
    id: row.id,
    name: row.name,
    score: row.score,
    standingLabel: row.standingLabel,
    notes: row.notes,
  };
}

export function toStateChanges(diff: StateDiff): StateChange[] {
  const changes: StateChange[] = [];
  if (diff.location) changes.push({ kind: "location", name: diff.location });
  for (const npc of diff.npcsAdded) {
    changes.push({ kind: "npc_met", name: npc.name, role: npc.role });
  }
  for (const npc of diff.npcsUpdated) {
    if (npc.relationshipDelta === 0) continue;
    changes.push({
      kind: "relationship",
      name: npc.newName ?? npc.name,
      delta: npc.relationshipDelta,
      label: npc.relationshipLabel,
    });
  }
  for (const item of diff.itemsGained) {
    changes.push({ kind: "item_gained", name: item.name, quantity: item.quantity });
  }
  for (const item of diff.itemsLost) {
    changes.push({ kind: "item_lost", name: item.name, quantity: item.quantity });
  }
  for (const faction of diff.factionsAdded) {
    changes.push({ kind: "faction_met", name: faction.name, label: faction.standingLabel });
  }
  for (const faction of diff.factionsUpdated) {
    if (faction.scoreDelta === 0) continue;
    changes.push({
      kind: "reputation",
      name: faction.name,
      delta: faction.scoreDelta,
      label: faction.standingLabel,
    });
  }
  if (diff.playerStatus) changes.push({ kind: "status", label: diff.playerStatus });
  if (diff.coinDelta !== undefined && diff.coinDelta !== 0) {
    changes.push({ kind: "coin", delta: diff.coinDelta });
  }
  if (diff.ending) changes.push({ kind: "world_ended", reason: diff.ending.reason });
  return changes;
}

export function toScene(row: Omit<SceneRow, "stateBefore">): Scene {
  return {
    id: row.id,
    turnNumber: row.turnNumber,
    userAction: row.userAction,
    roll: row.rngResult,
    narrativeText: row.narrativeText,
    choices: row.choices,
    changes: toStateChanges(row.stateDiff),
    createdAt: row.createdAt.toISOString(),
  };
}

export function toDrawerData(
  row: {
    world: WorldRowForClient;
    character: CharacterRow;
    traits: CharacterTraitRow[];
    npcs: NpcRow[];
    inventory: InventoryItemRow[];
    factions: FactionRow[];
  },
  modelUsageMeter: ModelUsageMeter,
  undoAvailable = false,
  knowledge?: NpcPlayerKnowledge,
): DrawerData {
  return {
    world: toWorldSummary(row.world),
    character: toCharacter(row.character, row.traits),
    npcs: row.npcs.map((npc) => toNpc(npc, knowledge)),
    inventory: row.inventory.map(toInventoryItem),
    factions: row.factions.map(toFaction),
    settings: toWorldSettings(row.world),
    storySoFar: row.world.rollingSummary,
    undoAvailable,
    modelUsageMeter,
    qualityExportEnabled: false,
    recentScenes: [],
  };
}
