import { z } from "zod";
import { npcColorIndexSchema } from "./npc-colors";
import { characterTraitsInputSchema, type CharacterTraitEntry } from "./traits";

/** Relationship and reputation scores both run from -10 to +10. */
export const SCORE_MIN = -10;
export const SCORE_MAX = 10;
export const scoreSchema = z.number().int().min(SCORE_MIN).max(SCORE_MAX);

export const nameSchema = z.string().trim().min(1).max(80);

export const pronounsPresetSchema = z.enum(["she/her", "he/him", "they/them"]);
export type PronounsPreset = z.infer<typeof pronounsPresetSchema>;

export const pronounsSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("preset"), value: pronounsPresetSchema }),
  z.object({ kind: z.literal("custom"), value: z.string().trim().min(1).max(40) }),
]);
export type Pronouns = z.infer<typeof pronounsSchema>;

export const DEFAULT_PRONOUNS = { kind: "preset", value: "they/them" } as const satisfies Pronouns;

const characterNameSchema = z.string().trim().min(1).max(40);
const characterBackgroundSchema = z.string().trim().max(500);

export const characterTraitInputSchema = characterTraitsInputSchema;

export const characterInputSchema = z.object({
  name: characterNameSchema,
  bio: characterBackgroundSchema,
  pronouns: pronounsSchema.optional().default(DEFAULT_PRONOUNS),
  goal: characterBackgroundSchema.optional().default(""),
  fear: characterBackgroundSchema.optional().default(""),
  traits: characterTraitInputSchema,
});

export type { CharacterTraitEntry };
export type CharacterInput = z.infer<typeof characterInputSchema>;

/** Saved world view: trait names for the drawer; roll tags live server-side on trait rows. */
export const characterSchema = characterInputSchema.omit({ traits: true }).extend({
  id: z.uuid(),
  currentStatus: z.string(),
  fortunePoints: z.number().int().nonnegative(),
  /** Spendable coin tracked separately from stackable currency items. */
  coinBalance: z.number().int().nonnegative(),
  traits: z.array(z.string().trim().min(1).max(40)),
});
export type Character = z.infer<typeof characterSchema>;

export const inventoryUseEffectSchema = z.enum(["restore_condition"]);
export type InventoryUseEffect = z.infer<typeof inventoryUseEffectSchema>;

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
  colorIndex: npcColorIndexSchema,
  whoSummary: z.string().nullable().default(null),
  inScene: z.boolean(),
  isLoveInterest: z.boolean(),
  affectionScore: scoreSchema,
  jealousyScore: scoreSchema,
  /** When set, links this NPC to a faction for standing on the People card. */
  factionName: z.string().nullable(),
});
export type Npc = z.infer<typeof npcSchema>;

export const inventoryItemSchema = z.object({
  id: z.uuid(),
  name: nameSchema,
  description: z.string(),
  quantity: z.number().int().positive(),
  isKeyItem: z.boolean(),
  isUsable: z.boolean(),
  useEffect: inventoryUseEffectSchema.nullable(),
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
