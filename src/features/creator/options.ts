import {
  DEFAULT_WORLD_SETTINGS,
  type Consequences,
  type HeatLevel,
  type LoveInterestMode,
  type ModelUsageStop,
  type ReadingLevel,
  type RomancePacing,
  type RngFrequency,
  type StoryMode,
  type Structure,
  type TurnLength,
  type WorldPreset,
  type WorldSettings,
} from "@/contracts";

export interface Option<T extends string> {
  value: T;
  label: string;
  description?: string;
  /** How this choice affects setup or generation load (honest, not timed). */
  paceNote?: string;
}

export interface PresetOption extends Option<WorldPreset> {
  description: string;
  /**
   * Full rule defaults for this preset (`preset_rule_defaults` in the preset pack).
   * Omitted fields keep {@link DEFAULT_WORLD_SETTINGS}.
   */
  presetRuleDefaults: Partial<WorldSettings>;
  /** Shown first among the trait suggestions. */
  traits: readonly string[];
}

export const STORY_MODES: readonly Option<StoryMode>[] = [
  {
    value: "adventure",
    label: "Adventure",
    description: "Exploration, danger, dice, gear, and factions.",
  },
  {
    value: "relationship",
    label: "Relationship",
    description: "Romance and social drama without adventure mechanics.",
  },
  {
    value: "both",
    label: "Both",
    description: "Blend relationship beats with full adventure systems.",
  },
];

export const PRESETS: readonly PresetOption[] = [
  {
    value: "low_magic_frontier",
    label: "Low-Magic Frontier",
    description: "Hard country, thin law, and magic that always costs something.",
    presetRuleDefaults: { storyMode: "adventure", magicTechLevel: 25 },
    traits: ["Trail-Hardened", "Plain-Spoken"],
  },
  {
    value: "cyberpunk_noir",
    label: "Cyberpunk Noir",
    description: "Wet neon, old debts, and a case nobody wants solved.",
    presetRuleDefaults: {
      tone: "Gritty & Noir",
      readingLevel: "literary",
      structure: "focused_questline",
      storyMode: "adventure",
      magicTechLevel: 85,
    },
    traits: ["Street-Smart", "Wired"],
  },
  {
    value: "deep_space_drift",
    label: "Deep-Space Drift",
    description: "A tired ship, a long dark, and not quite enough air.",
    presetRuleDefaults: {
      tone: "Pulpy & Cinematic",
      rngFrequency: "frequent",
      storyMode: "adventure",
      magicTechLevel: 80,
    },
    traits: ["Cool Under Pressure", "Tinkerer"],
  },
  {
    value: "modern_slice_of_life",
    label: "Modern Slice-of-Life",
    description: "Rent, neighbours, second chances. Small stakes that matter.",
    presetRuleDefaults: {
      tone: "Cozy & Relaxed",
      structure: "open_sandbox",
      consequences: "forgiving",
      rngFrequency: "off",
      storyMode: "both",
      magicTechLevel: 10,
    },
    traits: ["Warm", "Overcommitted"],
  },
  {
    value: "starlight_academy",
    label: "Starlight Academy",
    description:
      "A hilltop boarding school where exams, rumors, and the night sky compete for attention.",
    presetRuleDefaults: {
      mechanicsMode: "narrative_only",
      storyMode: "relationship",
      tone: "Grounded & Literary",
      readingLevel: "literary",
      structure: "sandbox_with_plot",
      consequences: "forgiving",
      rngFrequency: "off",
      romancePacing: "slow_burn",
      loveInterestMode: "single",
      modelUsageStop: "saver",
      turnLength: "snappy",
      magicTechLevel: 35,
    },
    traits: ["Stargazer", "Night-Owl Scholar"],
  },
  {
    value: "rose_hall_university",
    label: "Rose Hall University",
    description: "Old stone, clipped hedges, and affection guarded behind good manners.",
    presetRuleDefaults: {
      mechanicsMode: "narrative_only",
      storyMode: "relationship",
      tone: "Cozy & Relaxed",
      structure: "open_sandbox",
      consequences: "forgiving",
      rngFrequency: "off",
      romancePacing: "slow_burn",
      loveInterestMode: "single",
      modelUsageStop: "saver",
      turnLength: "novel",
      magicTechLevel: 15,
    },
    traits: ["Soft-Spoken", "Secret Romantic"],
  },
  {
    value: "arcane_collegium",
    label: "Arcane Collegium",
    description: "A conservatory of spellcraft where every lecture could rewrite your future.",
    presetRuleDefaults: {
      mechanicsMode: "narrative_only",
      storyMode: "relationship",
      tone: "Pulpy & Cinematic",
      structure: "focused_questline",
      consequences: "realistic",
      rngFrequency: "key_moments",
      romancePacing: "slow_burn",
      loveInterestMode: "triangle",
      modelUsageStop: "balanced",
      tapToRoll: true,
      magicTechLevel: 78,
    },
    traits: ["Spell-Prone", "Rule-Bender"],
  },
  {
    value: "fake_dating_semester",
    label: "Fake Dating Semester",
    description: "One term of pretending to be together—until the performance stops feeling false.",
    presetRuleDefaults: {
      mechanicsMode: "narrative_only",
      storyMode: "relationship",
      tone: "Cozy & Relaxed",
      structure: "focused_questline",
      consequences: "forgiving",
      rngFrequency: "off",
      romancePacing: "steady",
      heatLevel: "steamy",
      loveInterestMode: "single",
      modelUsageStop: "balanced",
      magicTechLevel: 20,
    },
    traits: ["Quick-Witted", "Guarded Heart"],
  },
  {
    value: "shogun_academy",
    label: "Shogun Academy",
    description:
      "A disciplined academy where duty, rivalry, and quiet longing share the courtyard.",
    presetRuleDefaults: {
      mechanicsMode: "narrative_only",
      storyMode: "relationship",
      tone: "Grounded & Literary",
      readingLevel: "literary",
      structure: "sandbox_with_plot",
      consequences: "realistic",
      rngFrequency: "key_moments",
      romancePacing: "slow_burn",
      loveInterestMode: "single",
      modelUsageStop: "balanced",
      tapToRoll: true,
      magicTechLevel: 42,
    },
    traits: ["Steadfast", "Restrained"],
  },
  {
    value: "academy_of_houses",
    label: "Academy of Houses",
    description:
      "Rival dormitories, shared traditions, and dances where allegiances get complicated.",
    presetRuleDefaults: {
      mechanicsMode: "narrative_only",
      storyMode: "relationship",
      tone: "Pulpy & Cinematic",
      structure: "sandbox_with_plot",
      consequences: "forgiving",
      rngFrequency: "off",
      romancePacing: "steady",
      loveInterestMode: "triangle",
      modelUsageStop: "saver",
      magicTechLevel: 48,
    },
    traits: ["House Loyal", "Politically Savvy"],
  },
  {
    value: "qa_anime_courtyard",
    label: "QA · Anime courtyard (multiple)",
    description:
      "Test preset: breezy rom-com at a boarding school, several classmates competing for your time—benchmark only, no explicit content.",
    presetRuleDefaults: {
      mechanicsMode: "narrative_only",
      storyMode: "relationship",
      tone: "Pulpy & Cinematic",
      readingLevel: "straightforward",
      structure: "sandbox_with_plot",
      consequences: "forgiving",
      rngFrequency: "off",
      romancePacing: "steady",
      heatLevel: "fade_to_black",
      loveInterestMode: "harem",
      modelUsageStop: "balanced",
      turnLength: "snappy",
      magicTechLevel: 32,
    },
    traits: ["Accidentally Popular", "Soft Heart"],
  },
  {
    value: "custom",
    label: "Custom Blank Canvas",
    description: "No template. Your premise decides everything.",
    presetRuleDefaults: { storyMode: "both" },
    traits: ["Curious", "Restless"],
  },
];

/** Six academy romance presets from the v2 preset pack (fiction-only blurbs). */
export const ROMANCE_ACADEMY_PRESET_IDS = [
  "starlight_academy",
  "rose_hall_university",
  "arcane_collegium",
  "fake_dating_semester",
  "shogun_academy",
  "academy_of_houses",
] as const satisfies readonly WorldPreset[];

export const ROMANCE_ACADEMY_PRESETS = PRESETS.filter((preset) =>
  (ROMANCE_ACADEMY_PRESET_IDS as readonly WorldPreset[]).includes(preset.value),
);

export const presetOption = (preset: WorldPreset): PresetOption =>
  PRESETS.find(({ value }) => value === preset)!;

export const presetSettings = (preset: WorldPreset): WorldSettings => ({
  ...DEFAULT_WORLD_SETTINGS,
  ...presetOption(preset).presetRuleDefaults,
});

export const STRUCTURES: readonly Option<Structure>[] = [
  {
    value: "open_sandbox",
    label: "Open Sandbox",
    description: "No main plot. Go anywhere and see what happens.",
  },
  {
    value: "sandbox_with_plot",
    label: "Sandbox + Background Plot",
    description: "Roam freely while something larger moves without you.",
  },
  {
    value: "focused_questline",
    label: "Focused Questline",
    description: "One clear goal pulls the story along.",
  },
];

export const CONSEQUENCES: readonly Option<Consequences>[] = [
  { value: "forgiving", label: "Forgiving", description: "Setbacks sting, but you can recover." },
  {
    value: "realistic",
    label: "Realistic",
    description: "Actions have lasting, believable costs.",
  },
  { value: "hardcore", label: "Hardcore", description: "Mistakes are permanent. You can die." },
];

export const TURN_LENGTHS: readonly Option<TurnLength>[] = [
  {
    value: "snappy",
    label: "Snappy",
    description: "2–3 short paragraphs a turn.",
    paceNote: "Faster turns — less text each time.",
  },
  {
    value: "novel",
    label: "Novel",
    description: "4–6 paragraphs a turn.",
    paceNote: "Slower turns — more text each time.",
  },
];

/** @deprecated Use {@link TURN_LENGTHS}. */
export const PACINGS = TURN_LENGTHS;

export const DICE: readonly Option<RngFrequency>[] = [
  { value: "off", label: "Off", description: "No dice. The story decides." },
  { value: "key_moments", label: "Key Moments", description: "A d20 for high-stakes moves only." },
  { value: "frequent", label: "Frequent", description: "A d20 for any contested move." },
];

export const HEAT_LEVELS: readonly Option<HeatLevel>[] = [
  {
    value: "fade_to_black",
    label: "Fade to black",
    description: "Tension and intimacy cut away before explicit detail.",
  },
  {
    value: "steamy",
    label: "Steamy",
    description: "Sensual scenes with strong implication, not graphic detail.",
  },
  {
    value: "explicit",
    label: "Explicit",
    description: "Adult intimate scenes when the story earns them.",
  },
];

export const READING_LEVELS: readonly Option<ReadingLevel>[] = [
  {
    value: "straightforward",
    label: "Straightforward",
    description: "Plain words and clear sentences. Easy to read at a glance.",
    paceNote: "Lighter scenes — a bit faster per turn.",
  },
  {
    value: "literary",
    label: "Literary",
    description: "Richer vocabulary and more varied sentences when the scene calls for it.",
    paceNote: "Denser scenes — a bit slower per turn.",
  },
];

export const ROMANCE_PACINGS: readonly Option<RomancePacing>[] = [
  {
    value: "slow_burn",
    label: "Slow burn",
    description: "Attraction and milestones unfold gradually.",
  },
  { value: "steady", label: "Steady", description: "Romance at a natural, moderate pace." },
  { value: "fast", label: "Fast", description: "Chemistry and beats can escalate quickly." },
];

export const LOVE_INTEREST_MODES: readonly Option<LoveInterestMode>[] = [
  {
    value: "single",
    label: "Single",
    description: "One primary romantic arc.",
    paceNote: "Simpler cast at world creation.",
  },
  {
    value: "triangle",
    label: "Love triangle",
    description: "Two viable interests, no forced early choice.",
    paceNote: "Richer cast rules — more to generate up front.",
  },
  {
    value: "harem",
    label: "Multiple",
    description: "Several romantic interests; player sets the focus.",
    paceNote: "Broadest cast rules — more to generate up front.",
  },
];

export const MODEL_USAGE_STOPS: readonly ModelUsageStop[] = ["saver", "balanced", "rich", "max"];

export const MODEL_USAGE: Record<
  ModelUsageStop,
  { label: string; description: string; paceNote: string }
> = {
  saver: {
    label: "Saver",
    description: "Fast, low-cost models for almost everything.",
    paceNote: "Fastest replies while you play.",
  },
  balanced: {
    label: "Balanced",
    description: "Stronger models for scenes, the best for turning points.",
    paceNote: "Middle ground on speed and quality.",
  },
  rich: {
    label: "Rich",
    description: "The best models for dialogue and major turns. Costs more.",
    paceNote: "Slower, heavier scenes on big moments.",
  },
  max: {
    label: "Max",
    description: "Top-tier models for narration whenever you play. Highest cost.",
    paceNote: "Slowest, richest narration every turn.",
  },
};

export function modelUsageStopIndex(stop: ModelUsageStop): number {
  return MODEL_USAGE_STOPS.indexOf(stop) + 1;
}

export function modelUsageStopFromIndex(index: number): ModelUsageStop {
  return MODEL_USAGE_STOPS[Math.min(MODEL_USAGE_STOPS.length, Math.max(1, index)) - 1]!;
}
