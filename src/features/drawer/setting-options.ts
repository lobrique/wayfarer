import type {
  Consequences,
  HeatLevel,
  LoveInterestMode,
  ModelUsageStop,
  ReadingLevel,
  RomancePacing,
  RngFrequency,
  StoryMode,
  Structure,
  TurnLength,
  TwistRevealEarn,
  TwistRevealMode,
  WorldSettings,
} from "@/contracts";
import { magicTechShortLabel } from "@/contracts/magic-tech";
import { NPC_ROMANCE_PAIRING_UI, PLAYER_ROMANCE_PAIRING_UI } from "@/contracts/romance-pairing";

interface Option {
  label: string;
  description: string;
}

export const MODEL_USAGE: Record<ModelUsageStop, Option> = {
  saver: { label: "Saver", description: "Uses the fast model for almost everything. Lowest cost." },
  balanced: {
    label: "Balanced",
    description: "Uses a stronger model, and the best one for big moments.",
  },
  rich: { label: "Rich", description: "Uses the best model for dialogue and major turns." },
  max: { label: "Max", description: "Top-tier models for narration whenever you play." },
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

export const TURN_LENGTH: Record<TurnLength, Option> = {
  snappy: { label: "Snappy", description: "2 to 3 short paragraphs a turn." },
  novel: { label: "Novel", description: "4 to 6 paragraphs a turn." },
};

/** @deprecated Use {@link TURN_LENGTH}. */
export const PACING = TURN_LENGTH;

export const HEAT_LEVEL: Record<HeatLevel, Option> = {
  fade_to_black: {
    label: "Fade to black",
    description: "Intimate moments cut away before explicit detail.",
  },
  steamy: {
    label: "Steamy",
    description: "Sensual scenes with strong implication, not graphic detail.",
  },
  explicit: {
    label: "Explicit",
    description: "Adult intimate scenes when the story earns them.",
  },
};

export const READING_LEVEL: Record<ReadingLevel, Option> = {
  straightforward: {
    label: "Straightforward",
    description: "Plain words and clear sentences. Easy to read at a glance.",
  },
  literary: {
    label: "Literary",
    description: "Richer vocabulary and more varied sentences when the scene calls for it.",
  },
};

export const ROMANCE_PACING: Record<RomancePacing, Option> = {
  slow_burn: { label: "Slow burn", description: "Romance unfolds gradually over many scenes." },
  steady: { label: "Steady", description: "A natural, moderate romantic pace." },
  fast: { label: "Fast", description: "Chemistry and milestones can escalate quickly." },
};

export const STORY_MODE: Record<StoryMode, Option> = {
  adventure: { label: "Adventure", description: "Exploration, danger, and mechanical stakes." },
  relationship: {
    label: "Relationship",
    description: "Romance and social drama without adventure mechanics.",
  },
  both: { label: "Both", description: "Relationship beats plus full adventure systems." },
};

export const LOVE_INTEREST_MODE: Record<LoveInterestMode, Option> = {
  single: { label: "Single", description: "One primary romantic arc." },
  triangle: { label: "Love triangle", description: "Two viable interests." },
  harem: { label: "Multiple", description: "Several romantic interests." },
};

export const TWIST_REVEAL_MODE: Record<TwistRevealMode, Option> = {
  sealed: {
    label: "Sealed secret",
    description: "A background beat stays hidden until play earns the reveal.",
  },
  shape_hint: {
    label: "Named shape",
    description: "You gave a vague hint; details stay sealed until the story pays them off.",
  },
  plain_sight: {
    label: "Plain sight",
    description: "No sealed background twist for this romance.",
  },
};

export const TWIST_REVEAL_EARN: Record<TwistRevealEarn, Option> = {
  discovery_first: {
    label: "Through discovery",
    description: "Discoveries and choices unlock the reveal.",
  },
  relationship_gate: {
    label: "Relationship milestones",
    description: "Trust and affection gates the unmasking.",
  },
  late_act: { label: "Late act", description: "The full reveal waits for a later story arc." },
};

export const SETTING_NAMES: Record<keyof WorldSettings, string> = {
  modelUsageStop: "Model usage",
  rngFrequency: "Dice rolls",
  tapToRoll: "Tap to roll",
  tone: "Tone",
  toneCustom: "Custom tone",
  readingLevel: "Reading level",
  structure: "Structure",
  consequences: "Consequences",
  turnLength: "Turn length",
  turnLengthAdaptive: "Adaptive turn length",
  mechanicsMode: "Mechanics",
  storyMode: "Story mode",
  heatLevel: "Heat level",
  romancePacing: "Romance pacing",
  loveInterestMode: "Love interests",
  playerRomancePairing: "Lead romance pairing",
  npcRomancePairing: "Other romance pairing",
  twistRevealMode: "Twist reveal",
  twistRevealEarn: "Earn the reveal",
  twistRevealNote: "Twist shape hint",
  magicTechLevel: "Magic / technology",
};

export function describeSetting<Name extends keyof WorldSettings>(
  name: Name,
  settings: WorldSettings,
): string {
  switch (name) {
    case "modelUsageStop":
      return MODEL_USAGE[settings.modelUsageStop].label;
    case "rngFrequency":
      return RNG_FREQUENCY[settings.rngFrequency].label;
    case "tapToRoll":
      return settings.tapToRoll ? "On" : "Off";
    case "structure":
      return STRUCTURE[settings.structure].label;
    case "consequences":
      return CONSEQUENCES[settings.consequences].label;
    case "turnLength":
      return TURN_LENGTH[settings.turnLength].label;
    case "turnLengthAdaptive":
      return settings.turnLengthAdaptive ? "On" : "Off";
    case "mechanicsMode":
      return settings.mechanicsMode === "narrative_only" ? "Narrative only" : "Full RPG";
    case "storyMode":
      return STORY_MODE[settings.storyMode].label;
    case "heatLevel":
      return HEAT_LEVEL[settings.heatLevel].label;
    case "romancePacing":
      return ROMANCE_PACING[settings.romancePacing].label;
    case "loveInterestMode":
      return LOVE_INTEREST_MODE[settings.loveInterestMode].label;
    case "playerRomancePairing":
      return PLAYER_ROMANCE_PAIRING_UI[settings.playerRomancePairing].label;
    case "npcRomancePairing":
      return NPC_ROMANCE_PAIRING_UI[settings.npcRomancePairing].label;
    case "twistRevealMode":
      return TWIST_REVEAL_MODE[settings.twistRevealMode].label;
    case "twistRevealEarn":
      return TWIST_REVEAL_EARN[settings.twistRevealEarn].label;
    case "twistRevealNote":
      return settings.twistRevealNote.trim() || "—";
    case "magicTechLevel":
      return magicTechShortLabel(settings.magicTechLevel);
    case "toneCustom":
      return settings.toneCustom ?? settings.tone;
    case "readingLevel":
      return READING_LEVEL[settings.readingLevel].label;
    default:
      return settings.tone;
  }
}
