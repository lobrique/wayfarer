import "server-only";
import { randomUUID } from "node:crypto";
import { asc, eq } from "drizzle-orm";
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
import { readAuthConfig } from "@/server/auth/config";
import { ownedActiveWorld } from "@/server/world-data/scope";
import {
  assertPgUniqueViolation,
  duplicateTitleError,
  WORLDS_USER_TITLE_UNIQUE,
} from "@/server/worlds/title";
import { npcNamesMentionedInText, syncNpcInScene } from "@/server/world-data/sync-npc-in-scene";

/** Clones a just-created world into the partner passcode library (same title and opening). */
export async function mirrorWorldToPartnerLibrary(worldId: string, db: Db): Promise<string | null> {
  const config = readAuthConfig();
  if (!config?.partnerPasscode) return null;

  const source = await db.query.worlds.findFirst({
    where: ownedActiveWorld(worldId, "primary"),
    with: {
      character: { with: { traits: true } },
      npcs: true,
      inventory: true,
      factions: true,
      scenes: { orderBy: asc(scenes.turnNumber) },
    },
  });
  if (!source || source.turnCount !== 0) return null;

  const opening = source.scenes.find((scene) => scene.turnNumber === 0);
  if (!opening) return null;

  try {
    return await db.transaction(async (tx) => {
      const [worldRow] = await tx
        .insert(worlds)
        .values({
          userId: "partner",
          title: source.title,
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
          undoUsedThisTurn: false,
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
          turnCount: 0,
          titleSeed: source.titleSeed,
          bannerSeed: source.bannerSeed,
          lastPlayedAt: source.lastPlayedAt,
          lastTeaser: source.lastTeaser,
        })
        .returning({ id: worlds.id });
      const newWorldId = worldRow!.id;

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
          source.npcs.map((npc) => ({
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
            inScene: npc.inScene,
            isLoveInterest: npc.isLoveInterest,
            affectionScore: npc.affectionScore,
            jealousyScore: npc.jealousyScore,
            factionName: npc.factionName,
          })),
        );
      }

      if (source.inventory.length > 0) {
        await tx.insert(inventoryItems).values(
          source.inventory.map((item) => ({
            worldId: newWorldId,
            name: item.name,
            description: item.description,
            quantity: item.quantity,
            isKeyItem: item.isKeyItem,
            isUsable: item.isUsable,
            useEffect: item.useEffect,
          })),
        );
      }

      if (source.factions.length > 0) {
        await tx.insert(factionsReputation).values(
          source.factions.map((faction) => ({
            worldId: newWorldId,
            name: faction.name,
            score: faction.score,
            standingLabel: faction.standingLabel,
            notes: faction.notes,
          })),
        );
      }

      await tx.insert(scenes).values({
        worldId: newWorldId,
        turnNumber: 0,
        requestId: randomUUID(),
        narrativeText: opening.narrativeText,
        choices: opening.choices,
        stateDiff: opening.stateDiff,
        modelUsed: opening.modelUsed,
      });

      const npcRows = await tx.query.npcs.findMany({ where: eq(npcs.worldId, newWorldId) });
      await syncNpcInScene(
        tx,
        newWorldId,
        npcRows,
        npcNamesMentionedInText(opening.narrativeText, npcRows),
      );

      return newWorldId;
    });
  } catch (error) {
    assertPgUniqueViolation(error, WORLDS_USER_TITLE_UNIQUE, () => {
      throw duplicateTitleError();
    });
    throw error;
  }
}
