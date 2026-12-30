import type { Db } from "@/db/client";
import { resolveIllustrationAdapter } from "./adapters/resolve";
import type { IllustrationImageAdapter } from "./adapters/types";
import {
  claimNextIllustrationJob,
  setIllustrationJobFailed,
  setIllustrationJobReady,
} from "./job-store";
import { illustrationPromptFromBrief } from "./prompt";
import { storeIllustrationAsset } from "./storage/store";

export type IllustrationConsumerDeps = {
  adapter?: IllustrationImageAdapter;
  env?: NodeJS.ProcessEnv;
};

/** Processes at most one pending job. Returns true when a job was claimed. */
export async function runIllustrationConsumerOnce(
  db: Db,
  deps: IllustrationConsumerDeps = {},
): Promise<boolean> {
  const env = deps.env ?? process.env;
  const adapter = deps.adapter ?? resolveIllustrationAdapter(env);
  const job = await claimNextIllustrationJob(db);
  if (!job) return false;

  try {
    const prompt = illustrationPromptFromBrief(job.brief);
    const generated = await adapter.generate({ brief: job.brief, prompt });
    const stored = await storeIllustrationAsset({
      worldId: job.worldId,
      jobId: job.id,
      beatId: job.beatId,
      brief: job.brief,
      bytes: generated.bytes,
      contentType: generated.contentType,
      env,
    });
    await setIllustrationJobReady(db, job.id, stored.assetUrl);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await setIllustrationJobFailed(db, job.id, message);
  }
  return true;
}

/** Drains the pending queue until empty (for scripts and tests). */
export async function drainIllustrationQueue(
  db: Db,
  deps: IllustrationConsumerDeps = {},
): Promise<number> {
  let processed = 0;
  while (await runIllustrationConsumerOnce(db, deps)) {
    processed += 1;
  }
  return processed;
}
