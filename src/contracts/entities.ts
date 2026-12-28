import { z } from "zod";

/** Relationship and reputation scores both run from -10 to +10. */
export const SCORE_MIN = -10;
export const SCORE_MAX = 10;
export const scoreSchema = z.number().int().min(SCORE_MIN).max(SCORE_MAX);

export const nameSchema = z.string().trim().min(1).max(80);

export const playerInputSchema = z.object({
  name: nameSchema,
  bio: z.string().trim().max(1000),
  traits: z.array(z.string().trim().min(1).max(40)).min(2).max(3),
});
export type PlayerInput = z.infer<typeof playerInputSchema>;

export const playerSchema = playerInputSchema.extend({
  id: z.uuid(),
  currentStatus: z.string(),
});
export type Player = z.infer<typeof playerSchema>;

/**
 * An NPC as the player may see them. Facts the Game Master keeps secret are
 * removed on the server before this type is built.
 */
export const npcSchema = z.object({
  id: z.uuid(),
  name: nameSchema,
  role: z.string(),
  relationshipScore: scoreSchema,
  relationshipLabel: z.string(),
  lastInteraction: z.string().nullable(),
  knownFacts: z.array(z.string()),
  isActive: z.boolean(),
  /** Null when the world has not recorded a stable personality yet. */
  coreTraits: z.string().nullable().default(null),
  appearancePrompt: z.string().nullable().default(null),
  referenceImageUrl: z.string().nullable().default(null),
});
export type Npc = z.infer<typeof npcSchema>;

export const inventoryItemSchema = z.object({
  id: z.uuid(),
  name: nameSchema,
  description: z.string(),
  quantity: z.number().int().positive(),
  isKeyItem: z.boolean(),
});
export type InventoryItem = z.infer<typeof inventoryItemSchema>;

export const factionSchema = z.object({
  id: z.uuid(),
  name: nameSchema,
  score: scoreSchema,
  standingLabel: z.string(),
  notes: z.string(),
});
export type Faction = z.infer<typeof factionSchema>;
