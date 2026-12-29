import "server-only";
import { z } from "zod";
import { nameSchema, scoreSchema } from "../entities";
import { npcColorIndexSchema } from "../npc-colors";
import { knownFactSchema, newFactionSchema, newItemSchema, newNpcSchema } from "./world-bible";

/**
 * What one turn changed, as extracted by the model and stored in `scenes.state_diff`.
 *
 * NPCs, items and factions are referred to by name, which is unique per world
 * ignoring case. Null means unchanged. This can carry secret facts, so clients
 * get `StateChange[]` from `toStateChanges()` instead.
 */
export const stateDiffSchema = z.object({
  location: z.string().min(1).nullable(),
  timeLabel: z.string().min(1).nullable(),
  playerStatus: z.string().min(1).nullable(),
  npcsAdded: z.array(newNpcSchema),
  npcsUpdated: z.array(
    z.object({
      name: nameSchema,
      /** Set when the player learns who "the hooded stranger" really is. */
      newName: nameSchema.nullable(),
      relationshipDelta: z.number().int().min(-20).max(20),
      relationshipLabel: z.string().min(1).nullable(),
      lastInteraction: z.string().min(1).nullable(),
      factsLearned: z.array(knownFactSchema),
      whoSummary: z.string().min(1).max(400).nullable().optional(),
      /** False when they die or leave the story. */
      isActive: z.boolean().nullable(),
    }),
  ),
  /** Adds to the quantity when the player already carries the item. */
  itemsGained: z.array(newItemSchema),
  itemsLost: z.array(z.object({ name: nameSchema, quantity: z.number().int().min(1) })),
  /** Omitted when coin did not change. Applied to `characters.coin_balance` after clamping. */
  coinDelta: z.number().int().min(-9999).max(9999).optional(),
  factionsAdded: z.array(newFactionSchema),
  factionsUpdated: z.array(
    z.object({
      name: nameSchema,
      scoreDelta: z.number().int().min(-20).max(20),
      standingLabel: z.string().min(1).nullable(),
      notes: z.string().nullable(),
    }),
  ),
  /** Set when the story is over, for example death in a Hardcore world. */
  ending: z.object({ reason: z.string().min(1) }).nullable(),
  /**
   * Set by the server when this turn replaced `rolling_summary`. Used on undo so a
   * later manual edit is not wiped. Never set by the model.
   */
  rollingSummaryWritten: z.string().optional(),
});
export type StateDiff = z.infer<typeof stateDiffSchema>;

/** A turn that changed nothing. Spread it to fill in the parts that did not change. */
export const emptyStateDiff = (): StateDiff => ({
  location: null,
  timeLabel: null,
  playerStatus: null,
  npcsAdded: [],
  npcsUpdated: [],
  itemsGained: [],
  itemsLost: [],
  factionsAdded: [],
  factionsUpdated: [],
  ending: null,
});

/**
 * Everything a turn can change, captured just before it ran and stored in
 * `scenes.state_before`. Undo restores it exactly, row ids included. World
 * settings are absent because undo leaves them alone.
 *
 * Old rows keep the shape they were saved with, so new fields must be optional.
 */
export const worldSnapshotSchema = z.object({
  world: z.object({
    currentLocation: z.string(),
    currentTimeLabel: z.string(),
    rollingSummary: z.string(),
    turnCount: z.number().int().nonnegative(),
    endedAt: z.iso.datetime().nullable(),
    endedReason: z.string().nullable(),
  }),
  player: z.object({
    currentStatus: z.string(),
    fortunePoints: z.number().int().nonnegative().optional(),
    coinBalance: z.number().int().nonnegative().optional(),
  }),
  npcs: z.array(
    z.object({
      id: z.uuid(),
      name: z.string(),
      role: z.string(),
      relationshipScore: scoreSchema,
      relationshipLabel: z.string(),
      lastInteraction: z.string().nullable(),
      knownFacts: z.array(knownFactSchema),
      isActive: z.boolean(),
      // Optional so a snapshot saved before these columns existed still restores.
      coreTraits: z.string().nullable().optional(),
      appearancePrompt: z.string().nullable().optional(),
      referenceImageUrl: z.string().nullable().optional(),
      colorIndex: npcColorIndexSchema.optional(),
      whoSummary: z.string().nullable().optional(),
      inScene: z.boolean().optional(),
      isLoveInterest: z.boolean().optional(),
      affectionScore: scoreSchema.optional(),
      jealousyScore: scoreSchema.optional(),
      factionName: z.string().nullable().optional(),
    }),
  ),
  inventory: z.array(
    z.object({
      id: z.uuid(),
      name: z.string(),
      description: z.string(),
      quantity: z.number().int().positive(),
      isKeyItem: z.boolean(),
      isUsable: z.boolean().optional(),
      useEffect: z.enum(["restore_condition"]).nullable().optional(),
    }),
  ),
  factions: z.array(
    z.object({
      id: z.uuid(),
      name: z.string(),
      score: scoreSchema,
      standingLabel: z.string(),
      notes: z.string(),
    }),
  ),
});
export type WorldSnapshot = z.infer<typeof worldSnapshotSchema>;
