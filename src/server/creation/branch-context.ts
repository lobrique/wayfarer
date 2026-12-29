import "server-only";
import {
  describeBranchWorld,
  isAcademyBranchPreset,
  type BranchWorldInput,
  type BranchWorldSourceSummary,
} from "@/contracts";
import { getDb, type Db } from "@/db/client";
import type { SessionUserId } from "@/server/auth/gate";
import { ownedActiveWorld } from "@/server/world-data/scope";
import { toWorldSummary } from "@/server/world-data/views";

export async function loadBranchWorldSource(
  input: BranchWorldInput,
  userId: SessionUserId,
  db?: Db,
): Promise<BranchWorldSourceSummary | null> {
  if (input.mode !== "fork" || !input.sourceWorldId) return null;
  const database = db ?? (await getDb());
  const row = await database.query.worlds.findFirst({
    columns: { worldBible: false },
    where: ownedActiveWorld(input.sourceWorldId, userId),
    with: { character: { columns: { name: true } } },
  });
  if (!row || !isAcademyBranchPreset(row.preset)) return null;
  const summary = toWorldSummary(row);
  return {
    title: summary.title,
    preset: summary.preset,
    genre: summary.genre,
    centralConflict: summary.centralConflict,
    lastTeaser: summary.lastTeaser,
    characterName: row.character?.name ?? null,
  };
}

export async function branchWorldPromptLine(
  input: BranchWorldInput,
  userId: SessionUserId,
  db: Db,
): Promise<string | null> {
  const source = await loadBranchWorldSource(input, userId, db);
  return describeBranchWorld(input, source);
}
