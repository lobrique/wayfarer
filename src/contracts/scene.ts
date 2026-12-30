import { z } from "zod";

export const DIFFICULTY_CLASSES = { easy: 10, moderate: 13, hard: 16, extreme: 19 } as const;
export const difficultyClassSchema = z.union([
  z.literal(10),
  z.literal(13),
  z.literal(16),
  z.literal(19),
]);
export type DifficultyClass = z.infer<typeof difficultyClassSchema>;

export const outcomeTierSchema = z.enum([
  "critical_failure",
  "clean_failure",
  "mixed_success",
  "clean_success",
  "critical_success",
]);
export type OutcomeTier = z.infer<typeof outcomeTierSchema>;

export const rollModifierSchema = z.object({
  source: z.enum(["trait", "item", "npc", "faction"]),
  /** What granted it, as shown in the roll pill, for example "Silver-Tongued". */
  label: z.string().min(1),
  value: z.union([z.literal(-2), z.literal(-1), z.literal(1), z.literal(2)]),
});
export type RollModifier = z.infer<typeof rollModifierSchema>;

export const rollResultSchema = z
  .object({
    /** What was attempted, for example "Talk the toll clerk round". */
    attempt: z.string().min(1),
    d20: z.number().int().min(1).max(20),
    modifiers: z.array(rollModifierSchema),
    total: z.number().int(),
    dc: difficultyClassSchema,
    tier: outcomeTierSchema,
  })
  .refine((roll) => roll.total === roll.modifiers.reduce((sum, m) => sum + m.value, roll.d20), {
    path: ["total"],
    message: "total must equal d20 plus its modifiers",
  });
export type RollResult = z.infer<typeof rollResultSchema>;

export const choiceSchema = z.object({
  /** Unique within its scene. A turn request refers to a choice by this id. */
  id: z.string().min(1).max(20),
  text: z.string().min(1).max(300),
  isRisky: z.boolean(),
  /** In-world stakes when isRisky; omitted on older saves. */
  riskReason: z.string().min(1).max(320).optional(),
});
export type Choice = z.infer<typeof choiceSchema>;

/** Choices returned by scene_outcome before the server assigns ids. */
export const generatedChoiceSchema = z.object({
  text: choiceSchema.shape.text,
  isRisky: choiceSchema.shape.isRisky,
  /** Empty string when not risky — keeps structured-output schemas anthropic-safe. */
  riskReason: z.string().max(320),
});
export type GeneratedChoice = z.infer<typeof generatedChoiceSchema>;

/** One visible consequence of a turn, rendered as a state-change pill. */
export const stateChangeSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("npc_met"), name: z.string(), role: z.string() }),
  z.object({
    kind: z.literal("relationship"),
    name: z.string(),
    delta: z.number().int(),
    label: z.string().nullable(),
  }),
  z.object({
    kind: z.literal("item_gained"),
    name: z.string(),
    quantity: z.number().int().positive(),
  }),
  z.object({
    kind: z.literal("item_lost"),
    name: z.string(),
    quantity: z.number().int().positive(),
  }),
  z.object({ kind: z.literal("faction_met"), name: z.string(), label: z.string() }),
  z.object({
    kind: z.literal("reputation"),
    name: z.string(),
    delta: z.number().int(),
    label: z.string().nullable(),
  }),
  z.object({ kind: z.literal("location"), name: z.string() }),
  z.object({ kind: z.literal("status"), label: z.string() }),
  z.object({ kind: z.literal("coin"), delta: z.number().int() }),
  z.object({ kind: z.literal("world_ended"), reason: z.string() }),
]);
export type StateChange = z.infer<typeof stateChangeSchema>;

export const sceneSchema = z.object({
  id: z.uuid(),
  /** 0 is the opening scene, which has no player action. */
  turnNumber: z.number().int().nonnegative(),
  userAction: z.string().nullable(),
  roll: rollResultSchema.nullable(),
  narrativeText: z.string(),
  /** Empty once the world has ended. */
  choices: z.array(choiceSchema).max(4),
  changes: z.array(stateChangeSchema),
  createdAt: z.iso.datetime(),
});
export type Scene = z.infer<typeof sceneSchema>;
