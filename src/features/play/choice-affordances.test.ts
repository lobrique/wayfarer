import { describe, expect, it } from "vitest";
import { choiceShowsDiceHint, diceHintsEnabled } from "./choice-affordances";

describe("diceHintsEnabled", () => {
  it("is on for adventure and both when dice are enabled", () => {
    expect(diceHintsEnabled("adventure", "key_moments")).toBe(true);
    expect(diceHintsEnabled("both", "frequent")).toBe(true);
  });

  it("is off when dice are off or story mode is relationship", () => {
    expect(diceHintsEnabled("both", "off")).toBe(false);
    expect(diceHintsEnabled("relationship", "key_moments")).toBe(false);
    expect(diceHintsEnabled("relationship", "frequent")).toBe(false);
  });
});

describe("choiceShowsDiceHint", () => {
  const risky = { id: "a", text: "Leap", isRisky: true };
  const safe = { id: "b", text: "Wait", isRisky: false };

  it("marks risky choices only when hints are enabled", () => {
    expect(choiceShowsDiceHint(risky, "both", "key_moments")).toBe(true);
    expect(choiceShowsDiceHint(safe, "both", "key_moments")).toBe(false);
    expect(choiceShowsDiceHint(risky, "relationship", "key_moments")).toBe(false);
  });
});
