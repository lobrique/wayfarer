import { z } from "zod";
import { characterSchema, factionSchema, inventoryItemSchema, npcSchema } from "./entities";
import { sceneSchema } from "./scene";
import { modelUsageMeterSchema } from "./model-pricing";
import { storyModeSchema, worldPresetSchema, worldSettingsSchema } from "./settings";

export const worldEndingSchema = z.object({
  reason: z.string(),
  endedAt: z.iso.datetime(),
});
export type WorldEnding = z.infer<typeof worldEndingSchema>;

/** What a library card shows. Play and drawer data reuse it as the world header. */
export const worldSummarySchema = z.object({
  id: z.uuid(),
  title: z.string(),
  preset: worldPresetSchema,
  genre: z.string(),
  currentLocation: z.string(),
  /** In-world time as the story tells it, for example "Day 3, dusk". */
  currentTimeLabel: z.string(),
  /** Turns the player has taken. Equals the latest scene's turnNumber. */
  turnCount: z.number().int().nonnegative(),
  /** Null while the story is still going. */
  ending: worldEndingSchema.nullable(),
  /** Stable after create; drives the library card banner on the client. */
  bannerSeed: z.number().int().positive(),
  /** One-line library hook; updated after each saved turn. */
  lastTeaser: z.string(),
  /** Opening tension set during world creation. */
  centralConflict: z.string(),
  storyMode: storyModeSchema,
  /** When the player last took a turn (or created the world). */
  lastPlayedAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});
export type WorldSummary = z.infer<typeof worldSummarySchema>;

export const libraryWorldSummarySchema = worldSummarySchema.extend({
  /** Protagonist name when character data is available (library only). */
  characterName: z.string().min(1).nullable(),
});
export type LibraryWorldSummary = z.infer<typeof libraryWorldSummarySchema>;

export const libraryDataSchema = z.object({
  /** Most recently played first. */
  worlds: z.array(libraryWorldSummarySchema),
});
export type LibraryData = z.infer<typeof libraryDataSchema>;

export const scenePageSchema = z.object({
  /** Oldest first. */
  scenes: z.array(sceneSchema),
  hasEarlier: z.boolean(),
});
export type ScenePage = z.infer<typeof scenePageSchema>;

export const playDataSchema = scenePageSchema.extend({
  world: worldSummarySchema,
  settings: worldSettingsSchema,
  /** False when consequence rules block another rewind right now. */
  undoAvailable: z.boolean(),
  /**
   * Short recap after a long break since the last play open. Null when fresh or
   * at turn zero.
   */
  playRecap: z.string().min(1).max(2000).nullable(),
  /** True when illustration jobs may run for this world (per-world flag or server env). */
  illustrationsEnabled: z.boolean(),
  /** Dev or WAYFARER_TURN_OPTIONS: show footer Turn options on mobile portrait. */
  turnOptionsEnabled: z.boolean(),
  /** WAYFARER_SCENE_CAST_BAR: show scene cast strip on mobile portrait. */
  sceneCastBarPortraitEnabled: z.boolean(),
  /** Protagonist fields for the turn-zero opening overview. */
  protagonistName: z.string().min(1),
  protagonistGoal: z.string(),
  /** Player-visible creation text from the world bible; null when missing. */
  openingPremise: z.string().min(1).nullable(),
  openingSetting: z.string().min(1).nullable(),
});
export type PlayData = z.infer<typeof playDataSchema>;

export const RECAP_STALE_MS = 30 * 60 * 1000;

export const drawerDataSchema = z.object({
  world: worldSummarySchema,
  character: characterSchema,
  npcs: z.array(npcSchema),
  inventory: z.array(inventoryItemSchema),
  factions: z.array(factionSchema),
  settings: worldSettingsSchema,
  /** False when consequence rules block another rewind right now. */
  undoAvailable: z.boolean(),
  /** The editable rolling summary. */
  storySoFar: z.string(),
  modelUsageMeter: modelUsageMeterSchema,
  /** Dev or WAYFARER_QUALITY_EXPORT: show Codex copy-for-review control. */
  qualityExportEnabled: z.boolean(),
  /** Last scenes for the quality bundle; empty when export is disabled. */
  recentScenes: z.array(sceneSchema),
});
export type DrawerData = z.infer<typeof drawerDataSchema>;
