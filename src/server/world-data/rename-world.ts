import "server-only";
import { getTableColumns, sql } from "drizzle-orm";
import { z } from "zod";
import type { RenameWorldResponse } from "@/contracts";
import { getDb, type Db } from "@/db/client";
import { worlds } from "@/db/schema";
import type { SessionUserId } from "@/server/auth/gate";
import { ApiError } from "@/server/http/api-route";
import {
  assertPgUniqueViolation,
  duplicateTitleError,
  WORLDS_USER_TITLE_UNIQUE,
} from "@/server/worlds/title";
import { ownedActiveWorld } from "./scope";

const { worldBible: _worldBible, ...clientColumns } = getTableColumns(worlds);
const keepUpdatedAt = { updatedAt: sql`${worlds.updatedAt}` };

const worldNotFound = () => new ApiError("not_found", "That world no longer exists.");

function requireWorldId(worldId: string): void {
  if (!z.uuid().safeParse(worldId).success) throw worldNotFound();
}

/** Changes the library title. Editing does not count as playing. */
export async function renameWorld(
  worldId: string,
  userId: SessionUserId,
  title: string,
  db?: Db,
): Promise<RenameWorldResponse> {
  requireWorldId(worldId);
  const database = db ?? (await getDb());
  try {
    const [row] = await database
      .update(worlds)
      .set({ title, ...keepUpdatedAt })
      .where(ownedActiveWorld(worldId, userId))
      .returning({ title: clientColumns.title });
    if (!row) throw worldNotFound();
    return row;
  } catch (error) {
    assertPgUniqueViolation(error, WORLDS_USER_TITLE_UNIQUE, () => {
      throw duplicateTitleError();
    });
    throw error;
  }
}
