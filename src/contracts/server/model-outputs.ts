import "server-only";
import { z } from "zod";
import { nameSchema } from "../entities";
import { choiceSchema, difficultyClassSchema } from "../scene";
import { rollTagSchema } from "../traits";
import { stateDiffSchema } from "./state";
import { newFactionSchema, newItemSchema, newNpcSchema, worldBibleSchema } from "./world-bible";

/** Output of the `world_bible` task: everything needed to save a new world except its opening scene. */
export const generatedWorldSchema = z.object({
  title: z.string().min(1).max(80),
  genre: z.string().min(1).max(40),
  currentLocation: z.string().min(1),
  currentTimeLabel: z.string().min(1),
  playerStatus: z.string().min(1),
  bible: worldBibleSchema,
  npcs: z.array(newNpcSchema).max(8),
  inventory: z.array(newItemSchema).max(10),
  factions: z.array(newFactionSchema).max(6),
});
export type GeneratedWorld = z.infer<typeof generatedWorldSchema>;

/**
 * Output of the `action_check` task. It names what might help or hurt; the dice
 * rules look those up in saved state and work out the modifiers, so the model
 * never supplies a number other than the DC.
 */
export const actionCheckSchema = z.object({
  /** Null when the action is mundane and simply happens. */
  roll: z
    .object({
      attempt: z.string().min(1),
      dc: difficultyClassSchema,
      /** High stakes or clearly risky. `key_moments` worlds roll only for these. */
      isKeyMoment: z.boolean(),
      /** Which roll tag this check uses; trait modifiers match this tag only. */
      rollTag: rollTagSchema,
      /** Trait names from the modifier list that apply to this roll; may be empty. */
      traits: z.array(z.string().min(1)).max(3),
      item: z.string().nullable(),
      npc: z.string().nullable(),
      faction: z.string().nullable(),
    })
    .nullable(),
  sceneKind: z.enum(["exploration", "dialogue", "action"]),
  /** An emotional turning point, betrayal or major story beat. */
  isPivotal: z.boolean(),
});
export type ActionCheck = z.infer<typeof actionCheckSchema>;

/**
 * A later picture pass may use this. Absent means "do not generate", so older
 * outputs and the fake storyteller stay valid.
 */
export const visualTriggerSchema = z.object({
  shouldGenerate: z.boolean(),
  reason: z.string().optional(),
  visualPrompt: z.string().optional(),
  /** NPCs whose saved appearance should stay consistent in the picture. */
  npcNames: z.array(z.string()).optional(),
});
export type VisualTrigger = z.infer<typeof visualTriggerSchema>;

/** Output of the `scene_outcome` task, extracted from finished narration. */
export const sceneOutcomeSchema = z.object({
  /** Three or four, or none when `stateDiff.ending` is set. The server assigns ids. */
  choices: z.array(choiceSchema.omit({ id: true })).max(4),
  stateDiff: stateDiffSchema,
  /** NPCs physically present when the scene ends; drives `in_scene` on the server. */
  npcsInScene: z.array(nameSchema).max(12).default([]),
  visualTrigger: visualTriggerSchema.optional(),
});
export type SceneOutcome = z.infer<typeof sceneOutcomeSchema>;
