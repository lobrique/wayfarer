import {
  DEFAULT_WORLD_SETTINGS,
  type Consequences,
  type ModelUsageTier,
  type Pacing,
  type RngFrequency,
  type Structure,
  type WorldPreset,
  type WorldSettings,
} from "@/contracts";

export interface Option<T extends string> {
  value: T;
  label: string;
  description?: string;
}

export interface PresetOption extends Option<WorldPreset> {
  description: string;
  /** What this preset changes from the defaults. It leaves pacing and model usage alone. */
  settings: Partial<Omit<WorldSettings, "pacing" | "modelUsageTier">>;
  /** Shown first among the trait suggestions. */
  traits: readonly string[];
}

export const PRESETS: readonly PresetOption[] = [
  {
    value: "low_magic_frontier",
    label: "Low-Magic Frontier",
    description: "Hard country, thin law, and magic that always costs something.",
    settings: {},
    traits: ["Trail-Hardened", "Plain-Spoken"],
  },
  {
    value: "cyberpunk_noir",
    label: "Cyberpunk Noir",
    description: "Wet neon, old debts, and a case nobody wants solved.",
    settings: { tone: "Gritty & Noir", structure: "focused_questline" },
    traits: ["Street-Smart", "Wired"],
  },
  {
    value: "deep_space_drift",
    label: "Deep-Space Drift",
    description: "A tired ship, a long dark, and not quite enough air.",
    settings: { tone: "Pulpy & Cinematic", rngFrequency: "frequent" },
    traits: ["Cool Under Pressure", "Tinkerer"],
  },
  {
    value: "modern_slice_of_life",
    label: "Modern Slice-of-Life",
    description: "Rent, neighbours, second chances. Small stakes that matter.",
    settings: {
      tone: "Cozy & Relaxed",
      structure: "open_sandbox",
      consequences: "forgiving",
      rngFrequency: "off",
    },
    traits: ["Warm", "Overcommitted"],
  },
  {
    value: "custom",
    label: "Custom Blank Canvas",
    description: "No template. Your premise decides everything.",
    settings: {},
    traits: ["Curious", "Restless"],
  },
];

export const presetOption = (preset: WorldPreset): PresetOption =>
  PRESETS.find(({ value }) => value === preset)!;

export const presetSettings = (preset: WorldPreset): WorldSettings => ({
  ...DEFAULT_WORLD_SETTINGS,
  ...presetOption(preset).settings,
});

const COMMON_TRAITS = ["Observant", "Silver-Tongued", "Heavy-Handed", "Light-Fingered", "Stubborn"];

export const suggestedTraits = (preset: WorldPreset): string[] => [
  ...presetOption(preset).traits,
  ...COMMON_TRAITS,
];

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

export const PACINGS: readonly Option<Pacing>[] = [
  { value: "snappy", label: "Snappy", description: "2–3 short paragraphs a turn." },
  { value: "novel", label: "Novel", description: "4–6 paragraphs a turn." },
];

export const DICE: readonly Option<RngFrequency>[] = [
  { value: "off", label: "Off", description: "No dice. The story decides." },
  { value: "key_moments", label: "Key Moments", description: "A d20 for high-stakes moves only." },
  { value: "frequent", label: "Frequent", description: "A d20 for any contested move." },
];

export const MODEL_USAGE: Record<ModelUsageTier, { label: string; description: string }> = {
  1: { label: "Eco", description: "Fast, low-cost models for almost everything." },
  2: { label: "Balanced", description: "Stronger models for scenes, the best for turning points." },
  3: {
    label: "Rich",
    description: "The best models for dialogue and major turns. Costs the most.",
  },
};
