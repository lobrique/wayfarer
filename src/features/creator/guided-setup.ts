import type { Step } from "./draft";
import { SHOW_SHARED_COOP_STEP } from "./creator-feature-flags";

/** Later v2 romance slices ship as wizard steps; empty when the guided path is complete. */
export const ROMANCE_V2_UPCOMING = [] as const;

const ROMANCE_GUIDED_STEPS_ALL: { step: Step; label: string }[] = [
  { step: "inspired_by", label: "Inspired by" },
  { step: "branch_world", label: "Branch world" },
  { step: "cast_scope", label: "Cast & scope" },
  { step: "shared_coop", label: "Shared co-op" },
  { step: "twist_reveal", label: "Twist reveal" },
  { step: "world", label: "Academy" },
  { step: "story", label: "Story" },
  { step: "character", label: "You" },
  { step: "rules", label: "Rules" },
  { step: "premise", label: "Opening" },
];

export const ROMANCE_GUIDED_STEPS = ROMANCE_GUIDED_STEPS_ALL.filter(
  (entry) => SHOW_SHARED_COOP_STEP || entry.step !== "shared_coop",
);

export function romanceGuidedStepIndex(step: Step): number {
  return ROMANCE_GUIDED_STEPS.findIndex((entry) => entry.step === step);
}
