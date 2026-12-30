import "server-only";
import { and, desc, eq, gt } from "drizzle-orm";
import { z } from "zod";
import type { UndoResponse } from "@/contracts";
import { getDb, type Db } from "@/db/client";
import { characters, scenes, worlds } from "@/db/schema";
import type { SessionUserId } from "@/server/auth/gate";
import { ApiError } from "@/server/http/api-route";
import { canUndoTurn, undoBlockedMessage } from "@/server/rules/consequences";
import { ownedActiveWorld } from "@/server/world-data/scope";
import { toScene, toWorldSettings, toWorldSummary } from "@/server/world-data/views";
import { restoreSnapshot } from "./restore";

const worldNotFound = () => new ApiError("not_found", "That world no longer exists.");

function requireWorldId(worldId: string): void {
  if (!z.uuid().safeParse(worldId).success) throw worldNotFound();
}

/** Removes one or more turns and restores the snapshot from before the anchor turn ran. */
export async function undoTurn(
  worldId: string,
  userId: SessionUserId,
  turnNumber: number,
  db?: Db,
): Promise<UndoResponse> {
  requireWorldId(worldId);
  const database = db ?? (await getDb());

  return database.transaction(async (tx) => {
    const world = await tx.query.worlds.findFirst({
      where: ownedActiveWorld(worldId, userId),
    });
    if (!world) throw worldNotFound();
    const settings = toWorldSettings(world);
    if (!canUndoTurn(settings.consequences, world.turnCount, world.undoUsedThisTurn)) {
      throw new ApiError(
        "invalid_request",
        undoBlockedMessage(settings.consequences, world.undoUsedThisTurn),
      );
    }

    if (turnNumber < 0 || turnNumber > world.turnCount) {
      throw new ApiError("stale_turn", "That turn has passed.");
    }
    if (turnNumber === 0 && world.turnCount === 0) {
      throw new ApiError("stale_turn", "That turn has passed.");
    }

    if (turnNumber < world.turnCount && settings.consequences !== "forgiving") {
      throw new ApiError("invalid_request", "Only the latest turn can be undone in this world.");
    }

    const character = await tx.query.characters.findFirst({
      where: eq(characters.worldId, worldId),
    });
    if (!character) throw worldNotFound();

    const anchorTurn = turnNumber === world.turnCount ? turnNumber : turnNumber + 1;
    const anchor = await tx.query.scenes.findFirst({
      where: and(eq(scenes.worldId, worldId), eq(scenes.turnNumber, anchorTurn)),
    });
    if (!anchor?.stateBefore) {
      throw new ApiError("stale_turn", "That turn has passed.");
    }

    const topScene =
      turnNumber === world.turnCount
        ? anchor
        : await tx.query.scenes.findFirst({
            where: and(eq(scenes.worldId, worldId), eq(scenes.turnNumber, world.turnCount)),
          });
    const written = topScene?.stateDiff.rollingSummaryWritten;
    const restoreSummary = written !== undefined && world.rollingSummary === written;

    await restoreSnapshot(tx, worldId, character.id, anchor.stateBefore, restoreSummary);
    const restoredTurnCount = anchor.stateBefore.world.turnCount;
    await tx.update(worlds).set({ undoUsedThisTurn: true }).where(eq(worlds.id, worldId));
    await tx
      .delete(scenes)
      .where(and(eq(scenes.worldId, worldId), gt(scenes.turnNumber, restoredTurnCount)));

    const [previous] = await tx.query.scenes.findMany({
      where: eq(scenes.worldId, worldId),
      orderBy: desc(scenes.turnNumber),
      limit: 1,
    });
    if (!previous) throw new Error(`World ${worldId} lost its opening scene`);

    const savedWorld = await tx.query.worlds.findFirst({
      columns: { worldBible: false },
      where: ownedActiveWorld(worldId, userId),
    });
    return { world: toWorldSummary(savedWorld!), scene: toScene(previous) };
  });
}
