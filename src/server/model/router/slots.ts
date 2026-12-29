import "server-only";
import type { ModelRouting, ModelTask } from "../provider";

/** Which of FAST_MODEL, WORLD_MODEL and DIALOGUE_MODEL answers. */
export type ModelSlot = "fast" | "world" | "dialogue";

/**
 * | Task                                     | Eco      | Balanced | Rich     |
 * | ---------------------------------------- | -------- | -------- | -------- |
 * | `world_bible`                            | world    | world    | world    |
 * | `action_check`, `scene_outcome`, summary | fast     | fast     | fast     |
 * | `narration`                              | fast     | world    | world    |
 * | `narration` of dialogue                  | fast     | world    | dialogue |
 * | `narration` of a pivotal scene           | fast     | dialogue | dialogue |
 * | `narration` with Deep Scene              | dialogue | dialogue | dialogue |
 *
 * Eco pays for a better model only when the player asks for one (Deep Scene) and
 * for the World Bible, which is written once and shapes every later turn.
 */
export function chooseModelSlot(task: ModelTask, routing: ModelRouting): ModelSlot {
  switch (task) {
    case "world_bible":
      return "world";
    case "action_check":
    case "scene_outcome":
    case "summary":
    case "custom_trait":
    case "tone_preview":
      return "fast";
    case "narration":
      return narrationSlot(routing);
  }
}

function narrationSlot({ usageTier, deepScene, sceneKind, isPivotal }: ModelRouting): ModelSlot {
  if (deepScene) return "dialogue";
  if (usageTier === 1) return "fast";
  if (isPivotal) return "dialogue";
  return usageTier === 3 && sceneKind === "dialogue" ? "dialogue" : "world";
}

export type ReasoningEffort = "low" | "medium";

/**
 * Providers default to medium or high effort, which delays the first word and
 * bills hidden tokens. Only work that gains from planning gets more than `low`.
 */
export function chooseReasoning(task: ModelTask, slot: ModelSlot): ReasoningEffort {
  return task === "world_bible" || slot === "dialogue" ? "medium" : "low";
}
