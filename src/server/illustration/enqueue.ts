import "server-only";
import type { IllustrationBrief } from "@/contracts";
import type { Db } from "@/db/client";
import { illustrationJobs } from "@/db/schema";
import { hashIllustrationBrief } from "./brief-hash";
import { illustrationsPipelineEnabled } from "./config";
import { processIllustrationJobsStub } from "./processor-stub";

export type EnqueueIllustrationInput = {
  worldId: string;
  world: { illustrationsEnabled: boolean };
  briefs: readonly IllustrationBrief[];
};

/** Inserts illustration jobs once per beat; ignores duplicate brief hashes. */
export async function enqueueIllustrationJobs(
  db: Db,
  input: EnqueueIllustrationInput,
): Promise<void> {
  if (!illustrationsPipelineEnabled(input.world) || input.briefs.length === 0) return;

  await db.transaction(async (tx) => {
    for (const brief of input.briefs) {
      const beatId = brief.beatId ?? brief.beatType;
      const briefHash = hashIllustrationBrief(brief);
      await tx
        .insert(illustrationJobs)
        .values({
          worldId: input.worldId,
          beatId,
          briefHash,
          status: "pending",
        })
        .onConflictDoNothing();
    }
  });

  await processIllustrationJobsStub(db, input.worldId);
}
