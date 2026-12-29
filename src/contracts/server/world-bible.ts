import "server-only";
import { z } from "zod";
import { nameSchema, scoreSchema } from "../entities";

/** Background plot the player has to discover. Never leaves the server. */
export const hiddenPlotSchema = z.object({
  /** What is really going on. */
  truth: z.string().min(1),
  /** Who drives it and what they want. */
  antagonist: z.string().min(1),
  /** What happens next if the player ignores it, in order. */
  developments: z.array(z.string().min(1)).min(1).max(8),
  /** Clues that can surface in play. */
  clues: z.array(z.string().min(1)).min(1).max(8),
});
export type HiddenPlot = z.infer<typeof hiddenPlotSchema>;

export const worldBibleSchema = z.object({
  premise: z.string().min(1),
  setting: z.string().min(1),
  /** Hard limits of the world, for example "Magic always costs blood or memory." */
  rules: z.array(z.string().min(1)).min(1).max(10),
  locations: z
    .array(z.object({ name: nameSchema, description: z.string().min(1) }))
    .min(1)
    .max(12),
  /** Null for open sandboxes, which have no background plot. */
  hiddenPlot: hiddenPlotSchema.nullable(),
});
export type WorldBible = z.infer<typeof worldBibleSchema>;

/**
 * One thing an NPC knows, remembers or wants. Secret facts, such as an agenda or
 * a manner of speech for the Game Master, reach prompts but never the player.
 */
export const knownFactSchema = z.object({ text: z.string().min(1), isSecret: z.boolean() });
export type KnownFact = z.infer<typeof knownFactSchema>;

export const newNpcSchema = z.object({
  name: nameSchema,
  role: z.string().min(1),
  relationshipScore: scoreSchema,
  relationshipLabel: z.string().min(1),
  knownFacts: z.array(knownFactSchema).max(12),
  whoSummary: z.string().min(1).max(400).optional(),
  isLoveInterest: z.boolean().optional(),
});
export type NewNpc = z.infer<typeof newNpcSchema>;

export const newItemSchema = z.object({
  name: nameSchema,
  description: z.string(),
  quantity: z.number().int().min(1).max(9999),
  isKeyItem: z.boolean(),
});
export type NewItem = z.infer<typeof newItemSchema>;

export const newFactionSchema = z.object({
  name: nameSchema,
  score: scoreSchema,
  standingLabel: z.string().min(1),
  notes: z.string(),
});
export type NewFaction = z.infer<typeof newFactionSchema>;
