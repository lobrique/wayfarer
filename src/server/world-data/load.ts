import "server-only";
import { and, asc, desc, eq, lt } from "drizzle-orm";
import { z } from "zod";
import type { DrawerData, LibraryData, PlayData, ScenePage } from "@/contracts";
import { getDb, type Db } from "@/db/client";
import { factionsReputation, inventoryItems, npcs, scenes, worlds } from "@/db/schema";
import type { SessionUserId } from "@/server/auth/gate";
import { ApiError } from "@/server/http/api-route";
import { loadModelUsageMeter } from "@/server/model/usage-budget";
import { canUndoTurn } from "@/server/rules/consequences";
import { activeLibraryWorlds, ownedActiveWorld } from "./scope";
import {
  stripDrawerDataForStoryMode,
  stripPlayDataForStoryMode,
  stripSceneForStoryMode,
} from "./story-mode";
import { illustrationsPipelineEnabled } from "@/server/illustration/config";
import { sceneCastBarPortraitEnvEnabled, turnOptionsEnvEnabled } from "@/server/play-ui/config";
import { qualityExportEnvEnabled } from "@/server/quality-export/config";
import { buildNpcPlayerKnowledge, buildPlayerKnownNpcNames } from "./npc-player-known-facts";
import { preparePlayRecap } from "./play-recap";
import { toDrawerData, toScene, toWorldSettings, toWorldSummary } from "./views";

const SCENE_PAGE_SIZE = 20;

const worldNotFound = () => new ApiError("not_found", "That world no longer exists.");

/** Throws `not_found` when this user does not own the world. */
export async function requireOwnedWorld(
  worldId: string,
  userId: SessionUserId,
  db?: Db,
): Promise<void> {
  if (!z.uuid().safeParse(worldId).success) throw worldNotFound();
  const owned = await (db ?? (await getDb())).query.worlds.findFirst({
    columns: { id: true },
    where: ownedActiveWorld(worldId, userId),
  });
  if (!owned) throw worldNotFound();
}

export async function loadLibrary(userId: SessionUserId, db?: Db): Promise<LibraryData> {
  const rows = await (db ?? (await getDb())).query.worlds.findMany({
    columns: { worldBible: false },
    where: activeLibraryWorlds(userId),
    orderBy: desc(worlds.lastPlayedAt),
    with: {
      character: {
        columns: { name: true },
      },
    },
  });
  return {
    worlds: rows.map((row) => ({
      ...toWorldSummary(row),
      characterName: row.character?.name ?? null,
    })),
  };
}

/** The latest scenes, or those before a turn when paging back. Empty when this user does not own the world. */
export async function loadScenes(
  worldId: string,
  userId: SessionUserId,
  options: { before?: number; limit?: number } = {},
  db?: Db,
): Promise<ScenePage> {
  const database = db ?? (await getDb());
  const limit = options.limit ?? SCENE_PAGE_SIZE;
  const owned = await database.query.worlds.findFirst({
    columns: { id: true, storyMode: true },
    where: ownedActiveWorld(worldId, userId),
  });
  if (!owned) return { scenes: [], hasEarlier: false };
  const rows = await database.query.scenes.findMany({
    columns: { stateBefore: false },
    where: and(
      eq(scenes.worldId, worldId),
      options.before === undefined ? undefined : lt(scenes.turnNumber, options.before),
    ),
    orderBy: desc(scenes.turnNumber),
    limit: limit + 1,
  });
  return {
    scenes: rows
      .slice(0, limit)
      .reverse()
      .map((row) => stripSceneForStoryMode(toScene(row), owned.storyMode)),
    hasEarlier: rows.length > limit,
  };
}

/** Null when this user has no such world. */
export async function loadPlayData(
  worldId: string,
  userId: SessionUserId,
  db?: Db,
): Promise<PlayData | null> {
  const database = db ?? (await getDb());
  const world = await database.query.worlds.findFirst({
    where: ownedActiveWorld(worldId, userId),
    with: {
      character: {
        columns: { name: true, goal: true },
      },
    },
  });
  if (!world) return null;
  const [page, playRecap] = await Promise.all([
    loadScenes(worldId, userId, {}, database),
    preparePlayRecap(world, userId, database),
  ]);
  const { worldBible, character, ...worldForClient } = world;
  if (!character) throw new Error(`World ${worldId} has no character`);
  const settings = toWorldSettings(worldForClient);
  return stripPlayDataForStoryMode({
    world: toWorldSummary(worldForClient),
    settings,
    illustrationsEnabled: illustrationsPipelineEnabled(worldForClient),
    turnOptionsEnabled: turnOptionsEnvEnabled(),
    sceneCastBarPortraitEnabled: sceneCastBarPortraitEnvEnabled(),
    undoAvailable: canUndoTurn(settings.consequences, world.turnCount, world.undoUsedThisTurn),
    playRecap,
    protagonistName: character.name,
    protagonistGoal: character.goal ?? "",
    openingPremise: worldBible.premise ?? null,
    openingSetting: worldBible.setting ?? null,
    ...page,
  });
}

/** Null when this user has no such world. */
export async function loadDrawerData(
  worldId: string,
  userId: SessionUserId,
  db?: Db,
): Promise<DrawerData | null> {
  const database = db ?? (await getDb());
  const row = await database.query.worlds.findFirst({
    columns: { worldBible: false },
    where: ownedActiveWorld(worldId, userId),
    with: {
      character: { with: { traits: true } },
      npcs: { orderBy: [desc(npcs.isActive), asc(npcs.name)] },
      inventory: { orderBy: [desc(inventoryItems.isKeyItem), asc(inventoryItems.name)] },
      factions: { orderBy: asc(factionsReputation.name) },
    },
  });
  if (!row) return null;
  const { character, npcs: npcRows, inventory, factions, ...world } = row;
  if (!character) throw new Error(`World ${worldId} has no character`);
  const { traits, ...characterRow } = character;
  const modelUsageMeter = await loadModelUsageMeter(userId, database);
  const settings = toWorldSettings(world);
  const qualityExportEnabled = qualityExportEnvEnabled();
  const [knowledgeSceneRows, recentScenePage] = await Promise.all([
    database.query.scenes.findMany({
      columns: { narrativeText: true, stateDiff: true },
      where: eq(scenes.worldId, worldId),
      orderBy: asc(scenes.turnNumber),
    }),
    qualityExportEnabled
      ? loadScenes(worldId, userId, { limit: 7 }, database)
      : Promise.resolve({ scenes: [], hasEarlier: false }),
  ]);
  const npcKnowledge = buildNpcPlayerKnowledge(knowledgeSceneRows);
  const playerKnownNpcNames = buildPlayerKnownNpcNames(knowledgeSceneRows, npcRows);
  const visibleNpcRows = npcRows.filter((npc) => playerKnownNpcNames.has(npc.name));
  const recentScenes = recentScenePage.scenes;
  return stripDrawerDataForStoryMode({
    ...toDrawerData(
      {
        world,
        character: characterRow,
        traits,
        npcs: visibleNpcRows,
        inventory,
        factions,
      },
      modelUsageMeter,
      canUndoTurn(settings.consequences, world.turnCount, world.undoUsedThisTurn),
      npcKnowledge,
    ),
    qualityExportEnabled,
    recentScenes,
  });
}
