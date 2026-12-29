import type { TwistRevealEarn, TwistRevealMode } from "@/contracts";
import type { Option } from "./options";

export const TWIST_REVEAL_MODE_OPTIONS: readonly Option<TwistRevealMode>[] = [
  {
    value: "sealed",
    label: "Sealed secret",
    description: "Wayfarer hides a background beat until you earn the reveal in play.",
  },
  {
    value: "shape_hint",
    label: "Name the shape",
    description:
      "Pick a vague fiction-only hint; details stay sealed until the story pays them off.",
  },
  {
    value: "plain_sight",
    label: "Plain sight",
    description: "Skip a sealed background secret — surprises stay in plain sight.",
  },
];

export const TWIST_REVEAL_EARN_OPTIONS: readonly Option<TwistRevealEarn>[] = [
  {
    value: "discovery_first",
    label: "Through clues",
    description: "Earn the reveal with choices, discoveries, and consequences.",
  },
  {
    value: "relationship_gate",
    label: "Relationship milestones",
    description: "Tie the full reveal to trust, honesty, or affection beats.",
  },
  {
    value: "late_act",
    label: "Late act",
    description: "Hold the unmasking for a later term arc or major campus event.",
  },
];
