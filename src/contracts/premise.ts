import { z } from "zod";
import { apiErrorSchema } from "./errors";
import { characterInputSchema } from "./entities";
import { branchWorldInputSchema } from "./branch-world";
import { castScopeInputSchema } from "./cast-scope";
import { sharedCoopInputSchema } from "./shared-coop";
import { inspiredByInputSchema } from "./inspired-by";
import { worldPresetSchema, worldSettingsSchema } from "./settings";

/** Analytics label when the player picks one of three generated hooks. */
export const premiseHookTypeSchema = z.enum([
  "forbidden_pull",
  "rivalry_spark",
  "fake_front",
  "quiet_pact",
  "duty_vs_heart",
  "second_chance",
  "outsider_arrival",
]);
export type PremiseHookType = z.infer<typeof premiseHookTypeSchema>;

export const premiseModeSchema = z.enum(["surprise", "own", "pick_three", "roll_for_it"]);
export type PremiseMode = z.infer<typeof premiseModeSchema>;

const premisePreviewContextSchema = z.object({
  preset: worldPresetSchema,
  settings: worldSettingsSchema,
  character: characterInputSchema.pick({ name: true, goal: true, fear: true, bio: true }),
  /** Bumps on reroll so the model offers fresh angles. */
  seed: z.number().int().nonnegative(),
  /** Guided romance only; optional for classic flows. */
  inspiredBy: inspiredByInputSchema.optional(),
  branchWorld: branchWorldInputSchema.optional(),
  castScope: castScopeInputSchema.optional(),
  sharedCoop: sharedCoopInputSchema.optional(),
});

export const generatePremisePreviewRequestSchema = premisePreviewContextSchema.extend({
  variant: z.enum(["single", "triple"]),
});
export type GeneratePremisePreviewRequest = z.infer<typeof generatePremisePreviewRequestSchema>;

export const premiseOptionSchema = z.object({
  hookType: premiseHookTypeSchema,
  /** Short card label, fiction only. */
  label: z.string().trim().min(1).max(80),
  premise: z.string().trim().min(1).max(600),
  centralConflict: z.string().trim().min(1).max(240),
});
export type PremiseOption = z.infer<typeof premiseOptionSchema>;

export const generatedPremisePreviewSchema = z.discriminatedUnion("variant", [
  z.object({
    variant: z.literal("single"),
    premise: z.string().trim().min(1).max(600),
    centralConflict: z.string().trim().min(1).max(240),
    hookType: premiseHookTypeSchema,
  }),
  z.object({
    variant: z.literal("triple"),
    options: z.array(premiseOptionSchema).length(3),
  }),
]);
export type GeneratedPremisePreview = z.infer<typeof generatedPremisePreviewSchema>;

export const generatePremisePolishRequestSchema = premisePreviewContextSchema.extend({
  draftPremise: z.string().trim().min(1).max(2000),
});
export type GeneratePremisePolishRequest = z.infer<typeof generatePremisePolishRequestSchema>;

export const generatedPremisePolishSchema = z.object({
  premise: z.string().trim().min(1).max(2000),
});
export type GeneratedPremisePolish = z.infer<typeof generatedPremisePolishSchema>;

/**
 * Pick-from-three preview stream (NDJSON). Progress events keep mobile clients from
 * looking hung while three hook options are drafted one at a time.
 */
export const premisePreviewStreamEventSchema = z.discriminatedUnion("phase", [
  z.object({
    phase: z.literal("drafting"),
    option_index: z.number().int().min(0).max(2),
  }),
  z.object({
    phase: z.literal("option"),
    option_index: z.number().int().min(0).max(2),
    option: premiseOptionSchema,
  }),
  z.object({
    phase: z.literal("done"),
    preview: z.object({
      variant: z.literal("triple"),
      options: z.array(premiseOptionSchema).length(3),
    }),
  }),
  z.object({
    phase: z.literal("failed"),
    error: apiErrorSchema,
  }),
]);
export type PremisePreviewStreamEvent = z.infer<typeof premisePreviewStreamEventSchema>;
