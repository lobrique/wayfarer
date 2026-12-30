import "server-only";
import { and, eq } from "drizzle-orm";
import type { IllustrationJob } from "@/contracts";
import type { Db } from "@/db/client";
import { illustrationJobs } from "@/db/schema";

export async function getIllustrationJob(
  db: Db,
  worldId: string,
  beatId: string,
): Promise<IllustrationJob | null> {
  const row = await db.query.illustrationJobs.findFirst({
    columns: { beatId: true, status: true, assetUrl: true },
    where: and(eq(illustrationJobs.worldId, worldId), eq(illustrationJobs.beatId, beatId)),
  });
  if (!row) return null;
  return {
    beatId: row.beatId,
    status: row.status,
    assetUrl: row.assetUrl,
  };
}
