import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import type { Scene, TurnAction, WorldSettings } from "@/contracts";
import type { WorldBible } from "@/contracts/server";
import { getDb, type Db } from "@/db/client";
import {
  factionsReputation,
  inventoryItems,
  npcs,
  scenes,
  worlds,
  type FactionRow,
  type InventoryItemRow,
  type NpcRow,
  type CharacterRow,
  type CharacterTraitRow,
  type SceneRow,
  type WorldRow,
} from "@/db/schema";
import type { SessionUserId } from "@/server/auth/gate";
import { ApiError } from "@/server/http/api-route";
import { traitNamesFromRows } from "@/server/characters/traits";
import { toScene, toWorldSettings } from "@/server/world-data/views";

const RECENT_SCENES = 7;
const worldNotFound = () => new ApiError("not_found", "That world no longer exists.");

function requireWorldId(worldId: string): void {
  if (!z.uuid().safeParse(worldId).success) throw worldNotFound();
}

export interface TurnContext {
  world: WorldRow;
  settings: WorldSettings;
  bible: WorldBible;
  character: CharacterRow;
  /** Trait names for rolls and Game Master context until C3 reads full trait rows. */
  traitNames: string[];
  traitRows: CharacterTraitRow[];
  npcs: NpcRow[];
  inventory: InventoryItemRow[];
  factions: FactionRow[];
  latestScene: SceneRow;
  recentScenes: Scene[];
}

/** Loads everything a turn needs. Throws `not_found` when this user has no such world. */
export async function loadTurnContext(
  worldId: string,
  userId: SessionUserId,
  db?: Db,
): Promise<TurnContext> {
  requireWorldId(worldId);
  const database = db ?? (await getDb());
  const row = await database.query.worlds.findFirst({
    where: and(eq(worlds.id, worldId), eq(worlds.userId, userId)),
    with: {
      character: { with: { traits: true } },
      npcs: { orderBy: npcs.name },
      inventory: { orderBy: inventoryItems.name },
      factions: { orderBy: factionsReputation.name },
    },
  });
  if (!row?.character) throw worldNotFound();

  const sceneRows = await database.query.scenes.findMany({
    where: eq(scenes.worldId, worldId),
    orderBy: desc(scenes.turnNumber),
    limit: RECENT_SCENES + 1,
  });
  const latest = sceneRows[0];
  if (!latest) throw new Error(`World ${worldId} has no scenes`);

  const recentScenes = sceneRows
    .slice(0, RECENT_SCENES)
    .reverse()
    .map((scene) => toScene(scene));

  const { character, npcs: npcRows, inventory, factions, worldBible } = row;
  const { traits: traitRows, ...characterRow } = character;
  const traitNames = traitNamesFromRows(traitRows);
  return {
    world: row,
    settings: toWorldSettings(row),
    bible: worldBible,
    character: characterRow,
    traitNames,
    traitRows,
    npcs: npcRows,
    inventory,
    factions,
    latestScene: latest,
    recentScenes,
  };
}

export function describeUserAction(action: TurnAction, latest: SceneRow): string {
  if (action.kind === "freeform") return action.text;
  const choice = latest.choices.find((entry) => entry.id === action.choiceId);
  if (!choice) {
    throw new ApiError("invalid_request", "That choice is no longer on screen.");
  }
  return choice.text;
}

export async function findSceneByRequestId(requestId: string, db?: Db) {
  return (db ?? (await getDb())).query.scenes.findFirst({ where: eq(scenes.requestId, requestId) });
}

export async function findLatestScene(worldId: string, db?: Db) {
  return (db ?? (await getDb())).query.scenes.findFirst({
    where: eq(scenes.worldId, worldId),
    orderBy: desc(scenes.turnNumber),
  });
}
