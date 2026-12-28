import { z } from "zod";
import { playerInputSchema } from "./entities";
import { worldPresetSchema, worldSettingsSchema } from "./settings";

/** Every JSON endpoint. AGENTS.md says which slice implements each one. */
export const apiPaths = {
  /** POST createWorldRequest -> createWorldResponse */
  worlds: () => "/api/worlds",
  /** PATCH updateSettingsRequest -> worldSettings */
  settings: (worldId: string) => `/api/worlds/${worldId}/settings`,
  /** PUT updateStoryRequest -> updateStoryRequest */
  story: (worldId: string) => `/api/worlds/${worldId}/story`,
  /** GET ?before=<turnNumber> -> scenePage */
  scenes: (worldId: string) => `/api/worlds/${worldId}/scenes`,
  /** POST turnRequest -> stream of turnEvent */
  turns: (worldId: string) => `/api/worlds/${worldId}/turns`,
  /** POST undoRequest -> undoResponse */
  undo: (worldId: string) => `/api/worlds/${worldId}/undo`,
} as const;

export const createWorldRequestSchema = z.object({
  /** Stored on the opening scene, so a double tap on Create cannot make two worlds. */
  requestId: z.uuid(),
  preset: worldPresetSchema,
  player: playerInputSchema,
  /** The player's own pitch. Null means "Surprise Me". */
  openingPremise: z.string().trim().min(1).max(2000).nullable(),
  settings: worldSettingsSchema,
});
export type CreateWorldRequest = z.infer<typeof createWorldRequestSchema>;

export const createWorldResponseSchema = z.object({ worldId: z.uuid() });
export type CreateWorldResponse = z.infer<typeof createWorldResponseSchema>;

export const updateSettingsRequestSchema = worldSettingsSchema.partial();
export type UpdateSettingsRequest = z.infer<typeof updateSettingsRequestSchema>;

export const updateStoryRequestSchema = z.object({ storySoFar: z.string().trim().max(20_000) });
export type UpdateStoryRequest = z.infer<typeof updateStoryRequestSchema>;
