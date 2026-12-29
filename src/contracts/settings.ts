import { z } from "zod";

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
  "custom",
]);
export type WorldPreset = z.infer<typeof worldPresetSchema>;

export const structureSchema = z.enum(["open_sandbox", "sandbox_with_plot", "focused_questline"]);
export type Structure = z.infer<typeof structureSchema>;

export const consequencesSchema = z.enum(["forgiving", "realistic", "hardcore"]);
export type Consequences = z.infer<typeof consequencesSchema>;

export const pacingSchema = z.enum(["snappy", "novel"]);
export type Pacing = z.infer<typeof pacingSchema>;

export const rngFrequencySchema = z.enum(["off", "key_moments", "frequent"]);
export type RngFrequency = z.infer<typeof rngFrequencySchema>;

/** 1 Eco, 2 Balanced, 3 Rich. */
export const modelUsageTierSchema = z.union([z.literal(1), z.literal(2), z.literal(3)]);
export type ModelUsageTier = z.infer<typeof modelUsageTierSchema>;

/** Narrative-only worlds skip dice and stats. Full RPG is how every world plays today. */
export const mechanicsModeSchema = z.enum(["narrative_only", "full_rpg"]);
export type MechanicsMode = z.infer<typeof mechanicsModeSchema>;

export const heatLevelSchema = z.enum(["fade_to_black", "steamy", "explicit"]);
export type HeatLevel = z.infer<typeof heatLevelSchema>;

export const romancePacingSchema = z.enum(["slow_burn", "steady", "fast"]);
export type RomancePacing = z.infer<typeof romancePacingSchema>;

export const loveInterestModeSchema = z.enum(["single", "triangle", "harem"]);
export type LoveInterestMode = z.infer<typeof loveInterestModeSchema>;

/** Tone is free text. These are the presets the UI offers. */
export const TONE_PRESETS = [
  "Grounded & Literary",
  "Gritty & Noir",
  "Pulpy & Cinematic",
  "Cozy & Relaxed",
] as const;

export const worldSettingsSchema = z.object({
  tone: z.string().trim().min(1).max(200),
  structure: structureSchema,
  consequences: consequencesSchema,
  pacing: pacingSchema,
  rngFrequency: rngFrequencySchema,
  modelUsageTier: modelUsageTierSchema,
  /**
   * Omitted means full RPG, including worlds saved before the field existed.
   * A partial settings update uses the enum without this default, so leaving
   * the field out does not change a world that was set to narrative only.
   */
  mechanicsMode: mechanicsModeSchema.default("full_rpg"),
  heatLevel: heatLevelSchema.default("fade_to_black"),
  romancePacing: romancePacingSchema.default("steady"),
  loveInterestMode: loveInterestModeSchema.default("single"),
});
export type WorldSettings = z.infer<typeof worldSettingsSchema>;

export const DEFAULT_WORLD_SETTINGS: WorldSettings = {
  tone: "Grounded & Literary",
  structure: "sandbox_with_plot",
  consequences: "realistic",
  pacing: "snappy",
  rngFrequency: "key_moments",
  modelUsageTier: 2,
  mechanicsMode: "full_rpg",
  heatLevel: "fade_to_black",
  romancePacing: "steady",
  loveInterestMode: "single",
};
