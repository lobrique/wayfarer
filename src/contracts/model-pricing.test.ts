import { describe, expect, it } from "vitest";
import {
  billableModelTask,
  MODEL_USAGE_COST_HINTS,
  MONTHLY_MODEL_USAGE_BUDGET_UNITS,
  TYPICAL_TURN_BUDGET_UNITS,
  typicalTurnBudgetHint,
  unitsForSlot,
} from "./model-pricing";
import { modelUsageStopSchema } from "./settings";

const ALL_STOPS = modelUsageStopSchema.options;

describe("model pricing config", () => {
  it("defines a cost hint for every usage stop", () => {
    for (const stop of ALL_STOPS) {
      expect(MODEL_USAGE_COST_HINTS[stop].length).toBeGreaterThan(10);
      expect(TYPICAL_TURN_BUDGET_UNITS[stop]).toBeGreaterThan(0);
    }
  });

  it("marks preview and custom traits as non-billable", () => {
    expect(billableModelTask("tone_preview")).toBe(false);
    expect(billableModelTask("custom_trait")).toBe(false);
    expect(billableModelTask("premise_preview")).toBe(false);
    expect(billableModelTask("premise_polish")).toBe(false);
    expect(billableModelTask("narration")).toBe(true);
  });

  it("weights slots in ascending cost order", () => {
    expect(unitsForSlot("fast")).toBeLessThan(unitsForSlot("world"));
    expect(unitsForSlot("world")).toBeLessThan(unitsForSlot("dialogue"));
  });

  it("formats a typical-turn hint from config", () => {
    expect(typicalTurnBudgetHint("balanced")).toContain(String(MONTHLY_MODEL_USAGE_BUDGET_UNITS));
  });
});
