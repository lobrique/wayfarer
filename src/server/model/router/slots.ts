import "server-only";
import type { ModelUsageStop } from "@/contracts";
import type { ModelRouting, ModelTask } from "../provider";

/** Which of FAST_MODEL, WORLD_MODEL and DIALOGUE_MODEL answers. */
export type ModelSlot = "fast" | "world" | "dialogue";

/**
 * | Task                                     | Saver    | Balanced | Rich     | Max      |
 * | ---------------------------------------- | -------- | -------- | -------- | -------- |
 * | `world_bible`                            | world    | world    | world    | world    |
 * | `action_check`, `scene_outcome`, summary | fast     | fast     | fast     | fast     |
 * | `narration`                              | fast     | world    | world    | dialogue |
 * | `narration` of dialogue                  | fast     | world    | dialogue | dialogue |
 * | `narration` of a pivotal scene           | fast     | dialogue | dialogue | dialogue |
 * | `narration` with Deep Scene              | dialogue | dialogue | dialogue | dialogue |
 * | `custom_trait`, `tone_preview`, premise  | fast     | fast     | fast     | fast     |
 *
 * Saver pays for a better model only when the player asks for one (Deep Scene) and
 * for the World Bible, which is written once and shapes every later turn.
 * Max uses the dialogue model for every narration turn.
 * During an early play visit, narration `usageStop` may be capped lower; see `session-ramp.ts`.
 */
export function chooseModelSlot(task: ModelTask, routing: ModelRouting): ModelSlot {
  switch (task) {
    case "world_bible":
      return "world";
    case "action_check":
    case "scene_outcome":
    case "summary":
    case "library_teaser":
    case "play_recap":
    case "custom_trait":
    case "tone_preview":
    case "premise_preview":
    case "premise_polish":
      return "fast";
    case "narration":
      return narrationSlot(routing);
  }
}

function narrationSlot({ usageStop, deepScene, sceneKind, isPivotal }: ModelRouting): ModelSlot {
  if (deepScene) return "dialogue";
  switch (usageStop) {
    case "saver":
      return "fast";
    case "balanced":
      if (isPivotal) return "dialogue";
      return "world";
    case "rich":
      if (isPivotal) return "dialogue";
      if (sceneKind === "dialogue") return "dialogue";
      return "world";
    case "max":
      return "dialogue";
  }
}

export type ReasoningEffort = "low" | "medium";

/**
 * Providers default to medium or high effort, which delays the first word and
 * bills hidden tokens. Only work that gains from planning gets more than `low`.
 */
export function chooseReasoning(task: ModelTask, slot: ModelSlot): ReasoningEffort {
  return task === "world_bible" || slot === "dialogue" ? "medium" : "low";
}

/** For tests: expected narration slot per stop under the same routing hints. */
export function narrationSlotsForStops(
  hints: Omit<ModelRouting, "usageStop">,
): Record<ModelUsageStop, ModelSlot> {
  const stops: ModelUsageStop[] = ["saver", "balanced", "rich", "max"];
  return Object.fromEntries(
    stops.map((usageStop) => [usageStop, narrationSlot({ usageStop, ...hints })]),
  ) as Record<ModelUsageStop, ModelSlot>;
}
