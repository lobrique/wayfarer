import "server-only";
import { eq } from "drizzle-orm";
import { getDb, type Db } from "@/db/client";
import { worlds } from "@/db/schema";
import type { SessionUserId } from "@/server/auth/gate";
import { requireOwnedWorld } from "./load";

/** Removes the world and everything that belongs to it. Throws `not_found` when unowned. */
export async function deleteWorld(worldId: string, userId: SessionUserId, db?: Db): Promise<void> {
  await requireOwnedWorld(worldId, userId, db);
  await (db ?? (await getDb())).delete(worlds).where(eq(worlds.id, worldId));
}
