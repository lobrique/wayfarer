import "server-only";
import { eq } from "drizzle-orm";
import type { CreateWorldRequest } from "@/contracts";
import { normalizeToneFields } from "@/contracts/settings";
import { emptyStateDiff } from "@/contracts/server";
import type { Db } from "@/db/client";
import { characters, factionsReputation, inventoryItems, npcs, scenes, worlds } from "@/db/schema";
import type { SessionUserId } from "@/server/auth/gate";
import { encodePronouns } from "@/server/characters/pronouns";
import { flawFortunePool } from "@/server/characters/fortune";
import { insertCharacterTraits } from "@/server/characters/traits";
import { newWorldSeeds } from "@/server/worlds/seeds";
import {
  assertPgUniqueViolation,
  duplicateTitleError,
  WORLDS_USER_TITLE_UNIQUE,
} from "@/server/worlds/title";
import { prepareNpcBatch } from "@/server/world-data/prepare-npc-row";
import { npcNamesMentionedInText, syncNpcInScene } from "@/server/world-data/sync-npc-in-scene";
import { enqueueCreationIllustrationBeats } from "@/server/illustration/seed-creation-beats";
import type { NewWorld } from "./generate";

/** The world an earlier attempt at this request made for this user, if there is one. */
export async function findCreatedWorld(
  requestId: string,
  db: Db,
  userId: SessionUserId,
): Promise<string | null> {
  const scene = await db.query.scenes.findFirst({
    columns: { worldId: true },
    where: eq(scenes.requestId, requestId),
    with: { world: { columns: { userId: true } } },
  });
  if (!scene || scene.world.userId !== userId) return null;
  return scene.worldId;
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
  userId: SessionUserId,
): Promise<string> {
  let illustrationSeed: Parameters<typeof enqueueCreationIllustrationBeats>[1] | null = null;
  try {
    const worldId = await db.transaction(async (tx) => {
      const settings = {
        ...request.settings,
        ...normalizeToneFields(request.settings.tone, request.settings.toneCustom),
      };
      const createdAt = new Date();
      const { bannerSeed } = newWorldSeeds();
      const [row] = await tx
        .insert(worlds)
        .values({
          userId,
          title: request.title,
          preset: request.preset,
          genre: world.genre,
          ...settings,
          centralConflict: request.centralConflict,
          worldBible: world.bible,
          currentLocation: world.currentLocation,
          currentTimeLabel: world.currentTimeLabel,
          titleSeed: request.titleSeed,
          bannerSeed,
          lastPlayedAt: createdAt,
        })
        .returning({ id: worlds.id });
      const worldId = row!.id;
      const inWorld = <T>(entry: T) => ({ ...entry, worldId });
      const { character: input } = request;

      const [characterRow] = await tx
        .insert(characters)
        .values(
          inWorld({
            name: input.name,
            bio: input.bio,
            pronouns: encodePronouns(input.pronouns),
            goal: input.goal,
            fear: input.fear,
            fortunePoints: flawFortunePool(input.traits.map((trait) => ({ type: trait.type }))),
            currentStatus: world.playerStatus,
          }),
        )
        .returning({ id: characters.id });
      await insertCharacterTraits(tx, characterRow!.id, input.traits);

      const preparedNpcs = prepareNpcBatch(world.npcs, [], settings.loveInterestMode);
      await tx.insert(npcs).values(preparedNpcs.map((npc) => inWorld(npc)));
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
      const npcRows = await tx.query.npcs.findMany({ where: eq(npcs.worldId, worldId) });
      await syncNpcInScene(
        tx,
        worldId,
        npcRows,
        npcNamesMentionedInText(opening.narrativeText, npcRows),
      );
      illustrationSeed = {
        worldId,
        illustrationsEnabled: false,
        preset: request.preset,
        tone: settings.tone,
        bible: world.bible,
        locationLabel: world.currentLocation,
        npcs: npcRows.map((npc) => ({
          id: npc.id,
          role: npc.role,
          isLoveInterest: npc.isLoveInterest,
        })),
      };
      return worldId;
    });
    if (illustrationSeed) {
      await enqueueCreationIllustrationBeats(db, illustrationSeed);
    }
    return worldId;
  } catch (error) {
    const existing = await findCreatedWorld(request.requestId, db, userId).catch(() => null);
    if (existing) return existing;
    assertPgUniqueViolation(error, WORLDS_USER_TITLE_UNIQUE, () => {
      throw duplicateTitleError();
    });
    throw error;
  }
}
