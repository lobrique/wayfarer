import "server-only";
import { eq } from "drizzle-orm";
import type { Db } from "@/db/client";
import { illustrationJobs } from "@/db/schema";

/**
 * C0 stand-in for the home GPU consumer (C1). Marks jobs ready with no asset URL
 * so play keeps the pixel banner until a real pipeline uploads blobs.
 */
export async function processIllustrationJobsStub(db: Db, worldId: string): Promise<void> {
  await db
    .update(illustrationJobs)
    .set({ status: "ready", assetUrl: null, error: null })
    .where(eq(illustrationJobs.worldId, worldId));
}
