import { z } from "zod";
import { characterSchema, characterInputSchema, inventoryItemSchema } from "./entities";
import { apiErrorSchema } from "./errors";
import {
  heatLevelSchema,
  loveInterestModeSchema,
  mechanicsModeSchema,
  readingLevelSchema,
  romancePacingSchema,
  turnLengthSchema,
  worldPresetSchema,
  worldSettingsSchema,
} from "./settings";
import { branchWorldInputSchema } from "./branch-world";
import { castScopeInputSchema } from "./cast-scope";
import { sharedCoopInputSchema } from "./shared-coop";
import { inspiredByInputSchema } from "./inspired-by";
import { premiseHookTypeSchema, premiseModeSchema } from "./premise";
import { illustrationJobSchema } from "./illustration";

/** Every JSON endpoint. AGENTS.md says which slice implements each one. */
export const apiPaths = {
  /** POST createWorldRequest -> stream of createWorldEvent */
  worlds: () => "/api/worlds",
  /** PATCH renameWorldRequest -> renameWorldResponse; DELETE -> 204 */
  world: (worldId: string) => `/api/worlds/${worldId}`,
  /** POST -> duplicateWorldResponse */
  duplicateWorld: (worldId: string) => `/api/worlds/${worldId}/duplicate`,
  /** POST generateCustomTraitRequest -> generatedCustomTrait */
  customTrait: () => "/api/traits/custom",
  /** POST generateTonePreviewRequest -> generatedTonePreview */
  tonePreview: () => "/api/tone/preview",
  /** POST generatePremisePreviewRequest -> generatedPremisePreview */
  premisePreview: () => "/api/premise/preview",
  /** POST generatePremisePreviewRequest (variant triple) -> NDJSON premisePreviewStreamEvent */
  premisePreviewStream: () => "/api/premise/preview/stream",
  /** POST generatePremisePolishRequest -> generatedPremisePolish */
  premisePolish: () => "/api/premise/polish",
  /** PATCH updateSettingsRequest -> worldSettings */
  settings: (worldId: string) => `/api/worlds/${worldId}/settings`,
  /** PUT updateStoryRequest -> updateStoryResponse, or `edit_conflict` */
  story: (worldId: string) => `/api/worlds/${worldId}/story`,
  /** GET ?before=<turnNumber> -> scenePage */
  scenes: (worldId: string) => `/api/worlds/${worldId}/scenes`,
  /** POST turnRequest -> stream of turnEvent */
  turns: (worldId: string) => `/api/worlds/${worldId}/turns`,
  /** POST undoRequest -> undoResponse */
  undo: (worldId: string) => `/api/worlds/${worldId}/undo`,
  /** POST useInventoryItemRequest -> drawerData (partial) */
  useInventoryItem: (worldId: string) => `/api/worlds/${worldId}/inventory/use`,
  /** GET -> illustrationJob for a beat id */
  illustration: (worldId: string, beatId: string) =>
    `/api/worlds/${worldId}/illustrations/${encodeURIComponent(beatId)}`,
} as const;

export const illustrationJobResponseSchema = illustrationJobSchema;
export type IllustrationJobResponse = z.infer<typeof illustrationJobResponseSchema>;

export const createWorldRequestSchema = z.object({
  /** Stored on the opening scene, so a double tap on Create cannot make two worlds. */
  requestId: z.uuid(),
  preset: worldPresetSchema,
  /** Player-chosen or shuffled library title; uniqueness is enforced per library account. */
  title: z.string().trim().min(1).max(80),
  /** Seed for reshuffling the preset title generator in the creator and when duplicating. */
  titleSeed: z.number().int().nonnegative(),
  character: characterInputSchema,
  /**
   * Confirmed opening premise from the premise step. Null only for legacy clients;
   * the creator always sends the player's final pick.
   */
  openingPremise: z.string().trim().min(1).max(2000).nullable(),
  premiseMode: premiseModeSchema,
  /** Set when premiseMode is pick_three; omitted otherwise. */
  premiseHookType: premiseHookTypeSchema.nullable().optional(),
  /** Player-facing tension the opening scenes should honor. */
  centralConflict: z.string().trim().min(1).max(240),
  settings: worldSettingsSchema,
  /** Trope moods from guided romance; defaults empty for classic create. */
  inspiredBy: inspiredByInputSchema.default({ tropes: [], note: "" }),
  /** What-if fork from a saved academy; fresh by default for classic create. */
  branchWorld: branchWorldInputSchema.default({
    mode: "fresh",
    sourceWorldId: null,
    whatIf: null,
    note: "",
  }),
  /** Ensemble size, POV, and roam from guided romance; defaults suit classic create. */
  castScope: castScopeInputSchema.default({
    castSize: "balanced",
    pov: "you_led",
    scope: "campus",
    note: "",
  }),
  /** Pass-and-play or partner-library co-op from guided romance; solo by default. */
  sharedCoop: sharedCoopInputSchema.default({
    mode: "solo",
    coPlayerName: "",
    coPlayerNote: "",
    handoffNote: "",
  }),
});
export type CreateWorldRequest = z.infer<typeof createWorldRequestSchema>;

export const renameWorldRequestSchema = z.object({
  title: z.string().trim().min(1).max(80),
});
export type RenameWorldRequest = z.infer<typeof renameWorldRequestSchema>;

export const renameWorldResponseSchema = z.object({ title: z.string() });
export type RenameWorldResponse = z.infer<typeof renameWorldResponseSchema>;

export const duplicateWorldResponseSchema = z.object({ worldId: z.uuid() });
export type DuplicateWorldResponse = z.infer<typeof duplicateWorldResponseSchema>;

export const createWorldStageSchema = z.enum(["world", "opening", "choices", "saving"]);
export type CreateWorldStage = z.infer<typeof createWorldStageSchema>;

/**
 * Creating a world takes several model calls, so the endpoint answers with
 * newline-delimited JSON: progress*, then world_created or creation_failed.
 * Errors found before streaming starts use a normal HTTP error status.
 */
export const createWorldEventSchema = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("progress"),
    stage: createWorldStageSchema,
    /** Null until the world has a name. */
    title: z.string().nullable(),
  }),
  z.object({ type: z.literal("world_created"), worldId: z.uuid() }),
  z.object({ type: z.literal("creation_failed"), error: apiErrorSchema }),
]);
export type CreateWorldEvent = z.infer<typeof createWorldEventSchema>;

// Drop setting defaults before making the object partial. Otherwise an update that
// omits a field would reset narrative-only worlds (or romance picks) to schema defaults.
export const updateSettingsRequestSchema = worldSettingsSchema
  .omit({
    storyMode: true,
    playerRomancePairing: true,
    npcRomancePairing: true,
    twistRevealMode: true,
    twistRevealEarn: true,
    twistRevealNote: true,
  })
  .extend({
    mechanicsMode: mechanicsModeSchema,
    heatLevel: heatLevelSchema,
    romancePacing: romancePacingSchema,
    readingLevel: readingLevelSchema,
    loveInterestMode: loveInterestModeSchema,
    turnLength: turnLengthSchema,
    turnLengthAdaptive: z.boolean(),
    tapToRoll: z.boolean(),
    toneCustom: worldSettingsSchema.shape.toneCustom,
    magicTechLevel: z.number().int().min(0).max(100),
  })
  .partial();
export type UpdateSettingsRequest = z.infer<typeof updateSettingsRequestSchema>;

export const STORY_SO_FAR_MAX_LENGTH = 20_000;

export const updateStoryRequestSchema = z.object({
  storySoFar: z.string().trim().max(STORY_SO_FAR_MAX_LENGTH),
  /**
   * The exact saved text this edit started from. If a turn, an undo or another
   * tab has changed it since, nothing is saved and the answer is `edit_conflict`.
   */
  baseStorySoFar: z.string(),
});
export type UpdateStoryRequest = z.infer<typeof updateStoryRequestSchema>;

export const updateStoryResponseSchema = z.object({ storySoFar: z.string() });
export type UpdateStoryResponse = z.infer<typeof updateStoryResponseSchema>;

export const useInventoryItemRequestSchema = z.object({ itemId: z.uuid() });
export type UseInventoryItemRequest = z.infer<typeof useInventoryItemRequestSchema>;

export const useInventoryItemResponseSchema = z.object({
  character: characterSchema,
  inventory: z.array(inventoryItemSchema),
});
export type UseInventoryItemResponse = z.infer<typeof useInventoryItemResponseSchema>;
