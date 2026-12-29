import { describe, expect, it } from "vitest";
import { modelUsageTierFromStop, normalizeToneFields, worldSettingsSchema } from "./settings";

describe("modelUsageTierFromStop", () => {
  it.each([
    ["saver", 1],
    ["balanced", 2],
    ["rich", 3],
    ["max", 3],
  ] as const)("maps %s to tier %i", (stop, tier) => {
    expect(modelUsageTierFromStop(stop)).toBe(tier);
  });
});

describe("normalizeToneFields", () => {
  it("clears toneCustom for a preset label", () => {
    expect(normalizeToneFields("Gritty & Noir")).toEqual({
      tone: "Gritty & Noir",
      toneCustom: null,
    });
  });

  it("stores custom prose in both fields", () => {
    expect(normalizeToneFields("Wry and tired")).toEqual({
      tone: "Wry and tired",
      toneCustom: "Wry and tired",
    });
  });
});

describe("worldSettingsSchema", () => {
  it("defaults tap-to-roll and adaptive length off", () => {
    const parsed = worldSettingsSchema.parse({
      tone: "Grounded & Literary",
      structure: "sandbox_with_plot",
      consequences: "realistic",
      turnLength: "snappy",
      rngFrequency: "off",
      modelUsageStop: "saver",
    });
    expect(parsed.tapToRoll).toBe(false);
    expect(parsed.turnLengthAdaptive).toBe(false);
    expect(parsed.toneCustom).toBeUndefined();
  });
});
