import "server-only";
import { and, eq, isNull } from "drizzle-orm";
import { worlds } from "@/db/schema";
import type { SessionUserId } from "@/server/auth/gate";

/** An owned world that is still in the library (not soft-deleted). */
export const ownedActiveWorld = (worldId: string, userId: SessionUserId) =>
  and(eq(worlds.id, worldId), eq(worlds.userId, userId), isNull(worlds.deletedAt));

/** Every library-visible world for this passcode session. */
export const activeLibraryWorlds = (userId: SessionUserId) =>
  and(eq(worlds.userId, userId), isNull(worlds.deletedAt));
