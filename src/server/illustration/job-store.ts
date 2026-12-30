import { and, asc, eq } from "drizzle-orm";
import type { IllustrationBrief } from "@/contracts";
import type { Db } from "@/db/client";
import { illustrationJobs, type IllustrationJobRow } from "@/db/schema";

export type ClaimedIllustrationJob = IllustrationJobRow & { brief: IllustrationBrief };

/** Claims the oldest pending job for this worker loop (single-consumer safe). */
export async function claimNextIllustrationJob(db: Db): Promise<ClaimedIllustrationJob | null> {
  return db.transaction(async (tx) => {
    const pending = await tx.query.illustrationJobs.findFirst({
      where: eq(illustrationJobs.status, "pending"),
      orderBy: asc(illustrationJobs.createdAt),
    });
    if (!pending?.brief) return null;

    const [claimed] = await tx
      .update(illustrationJobs)
      .set({ status: "running", updatedAt: new Date() })
      .where(and(eq(illustrationJobs.id, pending.id), eq(illustrationJobs.status, "pending")))
      .returning();

    if (!claimed?.brief) return null;
    return { ...claimed, brief: claimed.brief };
  });
}

export async function setIllustrationJobReady(
  db: Db,
  jobId: string,
  assetUrl: string,
): Promise<void> {
  await db
    .update(illustrationJobs)
    .set({
      status: "ready",
      assetUrl,
      error: null,
      updatedAt: new Date(),
    })
    .where(eq(illustrationJobs.id, jobId));
}

export async function setIllustrationJobFailed(
  db: Db,
  jobId: string,
  message: string,
): Promise<void> {
  await db
    .update(illustrationJobs)
    .set({
      status: "failed",
      error: message.slice(0, 2000),
      updatedAt: new Date(),
    })
    .where(eq(illustrationJobs.id, jobId));
}
