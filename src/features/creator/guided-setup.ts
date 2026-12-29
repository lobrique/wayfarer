import type { Step } from "./draft";

/** Later v2 romance slices (not built in guided setup slice 1). */
export const ROMANCE_V2_UPCOMING = [
  {
    id: "inspired_by",
    label: "Inspired by",
    blurb: "Borrow tone from a favorite story without copying it.",
  },
  {
    id: "branch_world",
    label: "Branch world",
    blurb: "Fork an existing academy into a new what-if term.",
  },
  {
    id: "cast_scope",
    label: "Cast & scope",
    blurb: "Shape who is in the ensemble and how wide the story roams.",
  },
  {
    id: "shared_coop",
    label: "Shared co-op",
    blurb: "Play the same world with someone else, pass-and-play style.",
  },
  {
    id: "twist_reveal",
    label: "Twist reveal",
    blurb: "Hide a secret beat from yourself until the story earns it.",
  },
] as const;

export const ROMANCE_GUIDED_STEPS: { step: Step; label: string }[] = [
  { step: "world", label: "Academy" },
  { step: "story", label: "Story" },
  { step: "character", label: "You" },
  { step: "rules", label: "Rules" },
  { step: "premise", label: "Opening" },
];

export function romanceGuidedStepIndex(step: Step): number {
  return ROMANCE_GUIDED_STEPS.findIndex((entry) => entry.step === step);
}
