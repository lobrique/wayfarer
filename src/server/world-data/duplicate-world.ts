import "server-only";
import { randomUUID } from "node:crypto";
import { asc } from "drizzle-orm";
import type { WorldSnapshot } from "@/contracts/server";
import { getDb, type Db } from "@/db/client";
import {
  characterTraits,
  characters,
  factionsReputation,
  inventoryItems,
  npcs,
  scenes,
  worlds,
} from "@/db/schema";
import type { SessionUserId } from "@/server/auth/gate";
import { ApiError } from "@/server/http/api-route";
import {
  assertPgUniqueViolation,
  duplicateTitleError,
  WORLDS_USER_TITLE_UNIQUE,
} from "@/server/worlds/title";
import { uniqueGeneratedTitle } from "@/server/worlds/unique-title";
import { ownedActiveWorld } from "./scope";

const worldNotFound = () => new ApiError("not_found", "That world no longer exists.");

type IdMaps = {
  npcs: Map<string, string>;
  items: Map<string, string>;
  factions: Map<string, string>;
};

function remapSnapshot(snapshot: WorldSnapshot, maps: IdMaps): WorldSnapshot {
  return {
    ...snapshot,
    npcs: snapshot.npcs.map((npc) => ({
      ...npc,
      id: maps.npcs.get(npc.id) ?? npc.id,
    })),
    inventory: snapshot.inventory.map((item) => ({
      ...item,
      id: maps.items.get(item.id) ?? item.id,
    })),
    factions: snapshot.factions.map((faction) => ({
      ...faction,
      id: maps.factions.get(faction.id) ?? faction.id,
    })),
  };
}

/** Clones the world, its progress and cast under a new title and banner. */
export async function duplicateWorld(
  worldId: string,
  userId: SessionUserId,
  db?: Db,
): Promise<{ worldId: string }> {
  const database = db ?? (await getDb());
  const source = await database.query.worlds.findFirst({
    where: ownedActiveWorld(worldId, userId),
    with: {
      character: { with: { traits: true } },
      npcs: true,
      inventory: true,
      factions: true,
      scenes: { orderBy: asc(scenes.turnNumber) },
    },
  });
  if (!source) throw worldNotFound();

  const { title, titleSeed, bannerSeed } = await uniqueGeneratedTitle(
    source.preset,
    userId,
    database,
  );
  const copiedAt = new Date();

  try {
    return await database.transaction(async (tx) => {
      const [worldRow] = await tx
        .insert(worlds)
        .values({
          userId: source.userId,
          title,
          preset: source.preset,
          genre: source.genre,
          tone: source.tone,
          toneCustom: source.toneCustom,
          readingLevel: source.readingLevel,
          structure: source.structure,
          consequences: source.consequences,
          turnLength: source.turnLength,
          turnLengthAdaptive: source.turnLengthAdaptive,
          rngFrequency: source.rngFrequency,
          tapToRoll: source.tapToRoll,
          modelUsageStop: source.modelUsageStop,
          undoUsedThisTurn: source.undoUsedThisTurn,
          mechanicsMode: source.mechanicsMode,
          storyMode: source.storyMode,
          heatLevel: source.heatLevel,
          romancePacing: source.romancePacing,
          loveInterestMode: source.loveInterestMode,
          playerRomancePairing: source.playerRomancePairing,
          npcRomancePairing: source.npcRomancePairing,
          twistRevealMode: source.twistRevealMode,
          twistRevealEarn: source.twistRevealEarn,
          twistRevealNote: source.twistRevealNote,
          magicTechLevel: source.magicTechLevel,
          centralConflict: source.centralConflict,
          worldBible: source.worldBible,
          currentLocation: source.currentLocation,
          currentTimeLabel: source.currentTimeLabel,
          rollingSummary: source.rollingSummary,
          turnCount: source.turnCount,
          endedAt: source.endedAt,
          endedReason: source.endedReason,
          titleSeed,
          bannerSeed,
          lastPlayedAt: copiedAt,
          lastTeaser: source.lastTeaser,
          lastOpenedAt: null,
          recapCache: null,
        })
        .returning({ id: worlds.id });
      const newWorldId = worldRow!.id;
      const maps: IdMaps = { npcs: new Map(), items: new Map(), factions: new Map() };

      if (source.character) {
        const [characterRow] = await tx
          .insert(characters)
          .values({
            worldId: newWorldId,
            name: source.character.name,
            bio: source.character.bio,
            pronouns: source.character.pronouns,
            goal: source.character.goal,
            fear: source.character.fear,
            fortunePoints: source.character.fortunePoints,
            coinBalance: source.character.coinBalance,
            currentStatus: source.character.currentStatus,
          })
          .returning({ id: characters.id });
        if (source.character.traits.length > 0) {
          await tx.insert(characterTraits).values(
            source.character.traits.map((trait) => ({
              characterId: characterRow!.id,
              traitId: trait.traitId,
              name: trait.name,
              type: trait.type,
              rollTags: trait.rollTags,
              modifier: trait.modifier,
              npcReaction: trait.npcReaction,
              downside: trait.downside,
              isCustom: trait.isCustom,
            })),
          );
        }
      }

      if (source.npcs.length > 0) {
        await tx.insert(npcs).values(
          source.npcs.map((npc) => {
            const id = randomUUID();
            maps.npcs.set(npc.id, id);
            return {
              id,
              worldId: newWorldId,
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
              inScene: false,
              isLoveInterest: npc.isLoveInterest,
              affectionScore: npc.affectionScore,
              jealousyScore: npc.jealousyScore,
              factionName: npc.factionName,
            };
          }),
        );
      }

      if (source.inventory.length > 0) {
        await tx.insert(inventoryItems).values(
          source.inventory.map((item) => {
            const id = randomUUID();
            maps.items.set(item.id, id);
            return {
              id,
              worldId: newWorldId,
              name: item.name,
              description: item.description,
              quantity: item.quantity,
              isKeyItem: item.isKeyItem,
              isUsable: item.isUsable,
              useEffect: item.useEffect,
            };
          }),
        );
      }

      if (source.factions.length > 0) {
        await tx.insert(factionsReputation).values(
          source.factions.map((faction) => {
            const id = randomUUID();
            maps.factions.set(faction.id, id);
            return {
              id,
              worldId: newWorldId,
              name: faction.name,
              score: faction.score,
              standingLabel: faction.standingLabel,
              notes: faction.notes,
            };
          }),
        );
      }

      if (source.scenes.length > 0) {
        await tx.insert(scenes).values(
          source.scenes.map((scene) => ({
            worldId: newWorldId,
            turnNumber: scene.turnNumber,
            requestId: randomUUID(),
            userAction: scene.userAction,
            rngResult: scene.rngResult,
            narrativeText: scene.narrativeText,
            imageUrl: scene.imageUrl,
            visualPrompt: scene.visualPrompt,
            choices: scene.choices,
            stateDiff: scene.stateDiff,
            stateBefore: scene.stateBefore ? remapSnapshot(scene.stateBefore, maps) : null,
            modelUsed: scene.modelUsed,
          })),
        );
      }

      return { worldId: newWorldId };
    });
  } catch (error) {
    assertPgUniqueViolation(error, WORLDS_USER_TITLE_UNIQUE, () => {
      throw duplicateTitleError();
    });
    throw error;
  }
}
