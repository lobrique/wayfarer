import { z } from "zod";
import type { ModelUsageStop } from "./settings";

/** Relative weight of a model slot on the monthly Model Usage budget. */
export const MODEL_SLOT_UNITS = {
  fast: 1,
  world: 4,
  dialogue: 8,
} as const;

export type ModelSlotKind = keyof typeof MODEL_SLOT_UNITS;

/** Tasks that never draw from the Model Usage budget (see §9 guardrails). */
export const FREE_MODEL_TASKS = [
  "tone_preview",
  "custom_trait",
  "premise_preview",
  "premise_polish",
] as const;

export function billableModelTask(task: string): boolean {
  return !(FREE_MODEL_TASKS as readonly string[]).includes(task);
}

/** Budget units charged for one model call at this slot. */
export function unitsForSlot(slot: ModelSlotKind): number {
  return MODEL_SLOT_UNITS[slot];
}

/** Calendar-month allowance in budget units for the signed-in user. */
export const MONTHLY_MODEL_USAGE_BUDGET_UNITS = 400;

/** Short hint under the model-usage slider; not live pricing math. */
export const MODEL_USAGE_COST_HINTS: Record<ModelUsageStop, string> = {
  saver: "Lowest cost — fast models for almost every turn.",
  balanced: "Typical cost — stronger models on most scenes.",
  rich: "Higher cost — premium models on dialogue and turning points.",
  max: "Highest cost — premium models on every turn of narration.",
};

/** Rough typical budget draw for one play turn at this stop (action + narration + outcome). */
export const TYPICAL_TURN_BUDGET_UNITS: Record<ModelUsageStop, number> = {
  saver: 3,
  balanced: 9,
  rich: 13,
  max: 18,
};

export function typicalTurnBudgetHint(stop: ModelUsageStop): string {
  return `Typical turn: ~${TYPICAL_TURN_BUDGET_UNITS[stop]} of ${MONTHLY_MODEL_USAGE_BUDGET_UNITS} monthly units.`;
}

export const modelUsageMeterSchema = z.object({
  /** Budget units spent in the current calendar month. */
  usedUnits: z.number().int().nonnegative(),
  budgetUnits: z.number().int().positive(),
  /** Human month label, e.g. "December 2026". */
  periodLabel: z.string().min(1),
});

export type ModelUsageMeter = z.infer<typeof modelUsageMeterSchema>;
