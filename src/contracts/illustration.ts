import { z } from "zod";

/** Story beats that can earn a dedicated illustration (v0; extend here). */
export const illustrationBeatTypeSchema = z.enum(["world_intro", "first_meeting"]);
export type IllustrationBeatType = z.infer<typeof illustrationBeatTypeSchema>;

/** Stable beat ids the play surface polls (v0: one id per beat type). */
export const ILLUSTRATION_BEAT_IDS: Record<IllustrationBeatType, string> = {
  world_intro: "world_intro",
  first_meeting: "first_meeting",
};

/** Stable beat id the play surface polls (defaults to beat type for v0 hooks). */
export const illustrationBeatIdSchema = z.string().trim().min(1).max(64);
export type IllustrationBeatId = z.infer<typeof illustrationBeatIdSchema>;

export const illustrationCastRefSchema = z.object({
  /** Set when the cast member maps to a saved NPC row. */
  npcId: z.uuid().optional(),
  /** Fiction-safe role label for prompts, never player private text. */
  roleLabel: z.string().trim().min(1).max(120),
});
export type IllustrationCastRef = z.infer<typeof illustrationCastRefSchema>;

export const illustrationFramingSchema = z.enum([
  "portrait_close",
  "portrait_mid",
  "wide_establishing",
]);
export type IllustrationFraming = z.infer<typeof illustrationFramingSchema>;

export const illustrationStylePresetSchema = z.enum(["storybook_soft", "saga_painted"]);
export type IllustrationStylePreset = z.infer<typeof illustrationStylePresetSchema>;

/** Inputs for a future image worker; safe to store and to expose without bible secrets. */
export const illustrationBriefSchema = z.object({
  beatType: illustrationBeatTypeSchema,
  beatId: illustrationBeatIdSchema.optional(),
  setting: z.string().trim().min(1).max(400),
  cast: z.array(illustrationCastRefSchema).max(6),
  mood: z.string().trim().min(1).max(200),
  framing: illustrationFramingSchema,
  stylePreset: illustrationStylePresetSchema,
});
export type IllustrationBrief = z.infer<typeof illustrationBriefSchema>;

export const illustrationJobStatusSchema = z.enum(["pending", "running", "ready", "failed"]);
export type IllustrationJobStatus = z.infer<typeof illustrationJobStatusSchema>;

export const illustrationJobSchema = z.object({
  beatId: illustrationBeatIdSchema,
  status: illustrationJobStatusSchema,
  /** Null while pending or when the stub has no asset yet. */
  assetUrl: z.string().url().nullable(),
});
export type IllustrationJob = z.infer<typeof illustrationJobSchema>;
