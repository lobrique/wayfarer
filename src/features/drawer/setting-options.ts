import type {
  Consequences,
  ModelUsageTier,
  Pacing,
  RngFrequency,
  Structure,
  WorldSettings,
} from "@/contracts";

interface Option {
  label: string;
  description: string;
}

export const MODEL_USAGE: Record<ModelUsageTier, Option> = {
  1: { label: "Eco", description: "Uses the fast model for almost everything. Lowest cost." },
  2: { label: "Balanced", description: "Uses a stronger model, and the best one for big moments." },
  3: { label: "Rich", description: "Uses the best model for all dialogue and major turns." },
};

export const RNG_FREQUENCY: Record<RngFrequency, Option> = {
  off: { label: "Off", description: "Never rolls dice." },
  key_moments: { label: "Key Moments Only", description: "Rolls when the stakes are high." },
  frequent: { label: "Frequent", description: "Rolls whenever an action could go either way." },
};

export const STRUCTURE: Record<Structure, Option> = {
  open_sandbox: { label: "Open Sandbox", description: "Go anywhere. No main plot." },
  sandbox_with_plot: {
    label: "Sandbox + Background Plot",
    description: "Go anywhere while something larger unfolds.",
  },
  focused_questline: { label: "Focused Questline", description: "One goal drives the story." },
};

export const CONSEQUENCES: Record<Consequences, Option> = {
  forgiving: { label: "Forgiving", description: "Mistakes are easy to recover from." },
  realistic: { label: "Realistic", description: "Actions have fair, lasting results." },
  hardcore: { label: "Hardcore", description: "Your character can die, and the story ends." },
};

export const PACING: Record<Pacing, Option> = {
  snappy: { label: "Snappy", description: "2 to 3 short paragraphs a turn." },
  novel: { label: "Novel", description: "4 to 6 paragraphs a turn." },
};

export const SETTING_NAMES: Record<keyof WorldSettings, string> = {
  modelUsageTier: "Model usage",
  rngFrequency: "Dice rolls",
  tone: "Tone",
  structure: "Structure",
  consequences: "Consequences",
  pacing: "Turn length",
  mechanicsMode: "Mechanics",
};

export function describeSetting<Name extends keyof WorldSettings>(
  name: Name,
  settings: WorldSettings,
): string {
  switch (name) {
    case "modelUsageTier":
      return MODEL_USAGE[settings.modelUsageTier].label;
    case "rngFrequency":
      return RNG_FREQUENCY[settings.rngFrequency].label;
    case "structure":
      return STRUCTURE[settings.structure].label;
    case "consequences":
      return CONSEQUENCES[settings.consequences].label;
    case "pacing":
      return PACING[settings.pacing].label;
    case "mechanicsMode":
      return settings.mechanicsMode === "narrative_only" ? "Narrative only" : "Full RPG";
    default:
      return settings.tone;
  }
}
