import "server-only";
import { and, getTableColumns, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import type {
  UpdateSettingsRequest,
  UpdateStoryRequest,
  UpdateStoryResponse,
  WorldSettings,
} from "@/contracts";
import { getDb, type Db } from "@/db/client";
import { worlds } from "@/db/schema";
import type { SessionUserId } from "@/server/auth/gate";
import { ApiError } from "@/server/http/api-route";
import { normalizeToneFields } from "@/contracts/settings";
import { ownedActiveWorld } from "@/server/world-data/scope";
import { toWorldSettings } from "@/server/world-data/views";

const { worldBible: _worldBible, ...clientColumns } = getTableColumns(worlds);

// The library sorts by updated_at as "most recently played", and editing is not playing.
const keepUpdatedAt = { updatedAt: sql`${worlds.updatedAt}` };

const worldNotFound = () => new ApiError("not_found", "That world no longer exists.");

function requireWorldId(worldId: string): void {
  if (!z.uuid().safeParse(worldId).success) throw worldNotFound();
}

/** Changes only the settings named in `patch`. The next turn reads them from the world row. */
export async function updateSettings(
  worldId: string,
  userId: SessionUserId,
  patch: UpdateSettingsRequest,
  db?: Db,
): Promise<WorldSettings> {
  requireWorldId(worldId);
  const tonePatch =
    patch.tone !== undefined
      ? normalizeToneFields(patch.tone, patch.toneCustom)
      : patch.toneCustom !== undefined
        ? { toneCustom: patch.toneCustom }
        : {};
  const [row] = await (db ?? (await getDb()))
    .update(worlds)
    .set({ ...patch, ...tonePatch, ...keepUpdatedAt })
    .where(ownedActiveWorld(worldId, userId))
    .returning(clientColumns);
  if (!row) throw worldNotFound();
  return toWorldSettings(row);
}

/** Replaces the rolling summary, but only while it is still the version the edit started from. */
export async function updateStory(
  worldId: string,
  userId: SessionUserId,
  { storySoFar, baseStorySoFar }: UpdateStoryRequest,
  db?: Db,
): Promise<UpdateStoryResponse> {
  requireWorldId(worldId);
  const database = db ?? (await getDb());
  const [row] = await database
    .update(worlds)
    .set({ rollingSummary: storySoFar, ...keepUpdatedAt })
    .where(
      and(
        ownedActiveWorld(worldId, userId),
        // Already holding the new text means this is a retry whose first answer was lost.
        inArray(worlds.rollingSummary, [baseStorySoFar, storySoFar]),
      ),
    )
    .returning({ storySoFar: worlds.rollingSummary });
  if (row) return row;

  const exists = await database.$count(worlds, ownedActiveWorld(worldId, userId));
  if (!exists) throw worldNotFound();
  throw new ApiError(
    "edit_conflict",
    "The story changed after you started editing, so nothing was saved.",
  );
}
