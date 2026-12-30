import { z } from "zod";
import { DEFAULT_MAGIC_TECH_LEVEL } from "./magic-tech";
import {
  DEFAULT_NPC_ROMANCE_PAIRING,
  DEFAULT_PLAYER_ROMANCE_PAIRING,
  npcRomancePairingSchema,
  playerRomancePairingSchema,
} from "./romance-pairing";
import { twistRevealEarnSchema, twistRevealModeSchema } from "./twist-reveal";

export const worldPresetSchema = z.enum([
  "low_magic_frontier",
  "cyberpunk_noir",
  "deep_space_drift",
  "modern_slice_of_life",
  "starlight_academy",
  "rose_hall_university",
  "arcane_collegium",
  "fake_dating_semester",
  "shogun_academy",
  "academy_of_houses",
  "qa_anime_courtyard",
  "custom",
]);
export type WorldPreset = z.infer<typeof worldPresetSchema>;

export const structureSchema = z.enum(["open_sandbox", "sandbox_with_plot", "focused_questline"]);
export type Structure = z.infer<typeof structureSchema>;

export const consequencesSchema = z.enum(["forgiving", "realistic", "hardcore"]);
export type Consequences = z.infer<typeof consequencesSchema>;

/** Paragraph depth per turn. */
export const turnLengthSchema = z.enum(["snappy", "novel"]);
export type TurnLength = z.infer<typeof turnLengthSchema>;

export const rngFrequencySchema = z.enum(["off", "key_moments", "frequent"]);
export type RngFrequency = z.infer<typeof rngFrequencySchema>;

export const modelUsageStopSchema = z.enum(["saver", "balanced", "rich", "max"]);
export type ModelUsageStop = z.infer<typeof modelUsageStopSchema>;

/** Narrative-only worlds skip dice and stats. Full RPG is how every world plays today. */
export const mechanicsModeSchema = z.enum(["narrative_only", "full_rpg"]);
export type MechanicsMode = z.infer<typeof mechanicsModeSchema>;

/**
 * What the story emphasizes. Relationship mode hides adventure mechanics on the
 * client and blocks death; adventure keeps combat and exploration systems.
 */
export const storyModeSchema = z.enum(["adventure", "relationship", "both"]);
export type StoryMode = z.infer<typeof storyModeSchema>;

export const heatLevelSchema = z.enum(["fade_to_black", "steamy", "explicit"]);
export type HeatLevel = z.infer<typeof heatLevelSchema>;

export const romancePacingSchema = z.enum(["slow_burn", "steady", "fast"]);
export type RomancePacing = z.infer<typeof romancePacingSchema>;

/** Vocabulary and sentence complexity in narration (not a model tier). */
export const readingLevelSchema = z.enum(["straightforward", "literary"]);
export type ReadingLevel = z.infer<typeof readingLevelSchema>;

export const loveInterestModeSchema = z.enum(["single", "triangle", "harem"]);
export type LoveInterestMode = z.infer<typeof loveInterestModeSchema>;

/** Tone is free text. These are the presets the UI offers. */
export const TONE_PRESETS = [
  "Grounded & Literary",
  "Gritty & Noir",
  "Pulpy & Cinematic",
  "Cozy & Relaxed",
] as const;

export type TonePreset = (typeof TONE_PRESETS)[number];

/** Static copy for the Rules tone picker (no model call). */
export const TONE_PRESET_DESCRIPTIONS: Record<TonePreset, string> = {
  "Grounded & Literary": "Specific, restrained prose; feeling through detail, not melodrama.",
  "Gritty & Noir": "Morally gray stakes, sharp edges, and consequences that stick.",
  "Pulpy & Cinematic": "Bold beats, vivid action, and scenes that feel larger than life.",
  "Cozy & Relaxed": "Gentle pacing, low pressure, and room to breathe between turns.",
};

export function isPresetTone(tone: string): boolean {
  return (TONE_PRESETS as readonly string[]).includes(tone);
}

export const worldSettingsSchema = z.object({
  tone: z.string().trim().min(1).max(200),
  /** Set when the player typed their own tone instead of a preset label. */
  toneCustom: z.string().trim().min(1).max(200).nullable().optional(),
  readingLevel: readingLevelSchema.default("straightforward"),
  structure: structureSchema,
  consequences: consequencesSchema,
  turnLength: turnLengthSchema,
  turnLengthAdaptive: z.boolean().default(false),
  rngFrequency: rngFrequencySchema,
  tapToRoll: z.boolean().default(false),
  modelUsageStop: modelUsageStopSchema,
  /**
   * Omitted means full RPG, including worlds saved before the field existed.
   * A partial settings update uses the enum without this default, so leaving
   * the field out does not change a world that was set to narrative only.
   */
  mechanicsMode: mechanicsModeSchema.default("full_rpg"),
  storyMode: storyModeSchema.default("both"),
  heatLevel: heatLevelSchema.default("fade_to_black"),
  romancePacing: romancePacingSchema.default("steady"),
  loveInterestMode: loveInterestModeSchema.default("single"),
  playerRomancePairing: playerRomancePairingSchema.default(DEFAULT_PLAYER_ROMANCE_PAIRING),
  npcRomancePairing: npcRomancePairingSchema.default(DEFAULT_NPC_ROMANCE_PAIRING),
  twistRevealMode: twistRevealModeSchema.default("sealed"),
  twistRevealEarn: twistRevealEarnSchema.default("discovery_first"),
  /** Vague fiction-only hint when twistRevealMode is shape_hint. */
  twistRevealNote: z.string().trim().max(200).default(""),
  /** How much magic vs advanced technology flavors the world (0 mundane, 100 wonder/tech). */
  magicTechLevel: z.number().int().min(0).max(100).default(DEFAULT_MAGIC_TECH_LEVEL),
});
export type WorldSettings = z.infer<typeof worldSettingsSchema>;

export const DEFAULT_WORLD_SETTINGS: WorldSettings = {
  tone: "Grounded & Literary",
  toneCustom: null,
  readingLevel: "straightforward",
  structure: "sandbox_with_plot",
  consequences: "realistic",
  turnLength: "snappy",
  turnLengthAdaptive: false,
  rngFrequency: "key_moments",
  tapToRoll: false,
  modelUsageStop: "balanced",
  mechanicsMode: "full_rpg",
  storyMode: "both",
  heatLevel: "fade_to_black",
  romancePacing: "steady",
  loveInterestMode: "single",
  playerRomancePairing: DEFAULT_PLAYER_ROMANCE_PAIRING,
  npcRomancePairing: DEFAULT_NPC_ROMANCE_PAIRING,
  twistRevealMode: "sealed",
  twistRevealEarn: "discovery_first",
  twistRevealNote: "",
  magicTechLevel: DEFAULT_MAGIC_TECH_LEVEL,
};

export {
  clampMagicTechLevel,
  DEFAULT_MAGIC_TECH_LEVEL,
  describeMagicTechLevel,
  magicTechShortLabel,
} from "./magic-tech";

/** Normalizes tone fields from a preset pick or custom text. */
export function normalizeToneFields(
  tone: string,
  toneCustom?: string | null,
): Pick<WorldSettings, "tone" | "toneCustom"> {
  const trimmed = tone.trim();
  if (toneCustom?.trim()) {
    return { tone: toneCustom.trim(), toneCustom: toneCustom.trim() };
  }
  if (isPresetTone(trimmed)) {
    return { tone: trimmed, toneCustom: null };
  }
  return { tone: trimmed, toneCustom: trimmed };
}
