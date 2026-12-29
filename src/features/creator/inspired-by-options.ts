import type { InspiredByTrope } from "@/contracts";

export type InspiredByOption = {
  value: InspiredByTrope;
  label: string;
  description: string;
};

/** Fiction archetypes only — safe for the public repo and prompts. */
export const INSPIRED_BY_TROPES: readonly InspiredByOption[] = [
  {
    value: "rivals_to_lovers",
    label: "Rivals to lovers",
    description: "Competing agendas, barbed wit, respect won the hard way.",
  },
  {
    value: "fake_couple",
    label: "Fake couple",
    description: "A staged relationship for appearances until feelings slip in.",
  },
  {
    value: "forbidden_romance",
    label: "Forbidden pull",
    description: "Attraction across a rule the school or houses enforce.",
  },
  {
    value: "slow_pining",
    label: "Slow pining",
    description: "Wanting someone you cannot say it to yet.",
  },
  {
    value: "grumpy_meets_soft",
    label: "Grumpy & sunshine",
    description: "Opposite temperaments orbiting each other.",
  },
  {
    value: "class_divide",
    label: "Class divide",
    description: "Different circles, mutual curiosity, sideways glances.",
  },
  {
    value: "forced_proximity",
    label: "Forced proximity",
    description: "Shared rooms, labs, or patrols that refuse distance.",
  },
  {
    value: "competition_spark",
    label: "Competition spark",
    description: "Ranks, trials, or debates that ignite chemistry.",
  },
  {
    value: "quiet_bond",
    label: "Quiet bond",
    description: "A tie kept private while others watch the surface drama.",
  },
  {
    value: "second_chance",
    label: "Second chance",
    description: "History between two people meeting again under new terms.",
  },
];

export const MAX_INSPIRED_BY_TROPES = 3;
