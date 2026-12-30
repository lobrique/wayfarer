import "server-only";
import type { WorldPreset } from "@/contracts";
import type { WorldBible } from "@/contracts/server";
import type { Db } from "@/db/client";
import { buildIllustrationBrief, type BriefBuilderNpc } from "./brief-builder";
import { CREATION_ILLUSTRATION_BEATS } from "./beat-manifest";
import { enqueueIllustrationJobs } from "./enqueue";

export async function enqueueCreationIllustrationBeats(
  db: Db,
  input: {
    worldId: string;
    illustrationsEnabled: boolean;
    preset: WorldPreset;
    tone: string;
    bible: WorldBible;
    locationLabel: string;
    npcs: readonly BriefBuilderNpc[];
  },
): Promise<void> {
  const briefs = CREATION_ILLUSTRATION_BEATS.map((beatType) =>
    buildIllustrationBrief(beatType, {
      preset: input.preset,
      tone: input.tone,
      bible: input.bible,
      locationLabel: input.locationLabel,
      npcs: input.npcs,
    }),
  );
  await enqueueIllustrationJobs(db, {
    worldId: input.worldId,
    world: { illustrationsEnabled: input.illustrationsEnabled },
    briefs,
  });
}
