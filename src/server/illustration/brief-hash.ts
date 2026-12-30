import { createHash } from "node:crypto";
import type { IllustrationBrief } from "@/contracts";

/** Stable digest for deduping jobs when the same brief is enqueued twice. */
export function hashIllustrationBrief(brief: IllustrationBrief): string {
  const canonical = JSON.stringify({
    beatType: brief.beatType,
    setting: brief.setting,
    cast: [...brief.cast].sort((a, b) => a.roleLabel.localeCompare(b.roleLabel)),
    mood: brief.mood,
    framing: brief.framing,
    stylePreset: brief.stylePreset,
  });
  return createHash("sha256").update(canonical).digest("hex");
}
