import "server-only";
import { and, asc, desc, eq, lt } from "drizzle-orm";
import type { DrawerData, LibraryData, PlayData, ScenePage } from "@/contracts";
import { getDb, type Db } from "@/db/client";
import { factionsReputation, inventoryItems, npcs, scenes, worlds } from "@/db/schema";
import { toDrawerData, toScene, toWorldSettings, toWorldSummary } from "./views";

const SCENE_PAGE_SIZE = 20;

export async function loadLibrary(db?: Db): Promise<LibraryData> {
  const rows = await (db ?? (await getDb())).query.worlds.findMany({
    columns: { worldBible: false },
    orderBy: desc(worlds.updatedAt),
  });
  return { worlds: rows.map(toWorldSummary) };
}

/** The latest scenes, or those before a turn when paging back. */
export async function loadScenes(
  worldId: string,
  options: { before?: number; limit?: number } = {},
  db?: Db,
): Promise<ScenePage> {
  const limit = options.limit ?? SCENE_PAGE_SIZE;
  const rows = await (db ?? (await getDb())).query.scenes.findMany({
    columns: { stateBefore: false },
    where: and(
      eq(scenes.worldId, worldId),
      options.before === undefined ? undefined : lt(scenes.turnNumber, options.before),
    ),
    orderBy: desc(scenes.turnNumber),
    limit: limit + 1,
  });
  return {
    scenes: rows.slice(0, limit).reverse().map(toScene),
    hasEarlier: rows.length > limit,
  };
}

/** Null when the world does not exist. */
export async function loadPlayData(worldId: string, db?: Db): Promise<PlayData | null> {
  const database = db ?? (await getDb());
  const [world, page] = await Promise.all([
    database.query.worlds.findFirst({
      columns: { worldBible: false },
      where: eq(worlds.id, worldId),
    }),
    loadScenes(worldId, {}, database),
  ]);
  if (!world) return null;
  return { world: toWorldSummary(world), settings: toWorldSettings(world), ...page };
}

/** Null when the world does not exist. */
export async function loadDrawerData(worldId: string, db?: Db): Promise<DrawerData | null> {
  const row = await (db ?? (await getDb())).query.worlds.findFirst({
    columns: { worldBible: false },
    where: eq(worlds.id, worldId),
    with: {
      player: true,
      npcs: { orderBy: [desc(npcs.isActive), asc(npcs.name)] },
      inventory: { orderBy: [desc(inventoryItems.isKeyItem), asc(inventoryItems.name)] },
      factions: { orderBy: asc(factionsReputation.name) },
    },
  });
  if (!row) return null;
  const { player, npcs: npcRows, inventory, factions, ...world } = row;
  if (!player) throw new Error(`World ${worldId} has no player`);
  return toDrawerData({ world, player, npcs: npcRows, inventory, factions });
}
