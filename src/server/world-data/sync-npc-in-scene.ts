import "server-only";
import { and, eq, inArray } from "drizzle-orm";
import type { Db } from "@/db/client";
import { npcs } from "@/db/schema";
import { normalizeName } from "@/server/turns/names";

type Tx = Parameters<Parameters<Db["transaction"]>[0]>[0];

/**
 * Clears `in_scene` for every NPC in the world, then marks those named in the
 * latest turn outcome. Runs once per saved turn inside the same transaction.
 */
export async function syncNpcInScene(
  tx: Tx,
  worldId: string,
  npcRows: readonly { id: string; name: string }[],
  namesInScene: readonly string[],
): Promise<void> {
  await tx.update(npcs).set({ inScene: false }).where(eq(npcs.worldId, worldId));

  const presentIds = npcRows
    .filter((row) => namesInScene.some((name) => normalizeName(row.name) === normalizeName(name)))
    .map((row) => row.id);

  if (presentIds.length === 0) return;

  await tx
    .update(npcs)
    .set({ inScene: true })
    .where(and(eq(npcs.worldId, worldId), inArray(npcs.id, presentIds)));
}

/** Backfill helper when a turn omits the field: anyone named in the narration. */
export function npcNamesMentionedInText(
  text: string,
  npcRows: readonly { name: string }[],
): string[] {
  const lower = text.toLowerCase();
  return npcRows.filter((row) => lower.includes(row.name.toLowerCase())).map((row) => row.name);
}
