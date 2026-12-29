import "server-only";
import { getDb, type Db } from "@/db/client";
import { worlds } from "@/db/schema";
import type { SessionUserId } from "@/server/auth/gate";
import { requireOwnedWorld } from "./load";
import { ownedActiveWorld } from "./scope";

/** Soft-deletes the world so it leaves the library. Throws `not_found` when unowned. */
export async function deleteWorld(worldId: string, userId: SessionUserId, db?: Db): Promise<void> {
  await requireOwnedWorld(worldId, userId, db);
  await (db ?? (await getDb()))
    .update(worlds)
    .set({ deletedAt: new Date() })
    .where(ownedActiveWorld(worldId, userId));
}
