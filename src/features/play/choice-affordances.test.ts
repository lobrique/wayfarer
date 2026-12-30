import { describe, expect, it } from "vitest";
import {
  choiceShowsDiceHint,
  choicesIncludeRisky,
  diceHintsEnabled,
  riskyChoiceDetail,
  riskyFooterLegend,
} from "./choice-affordances";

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

describe("choicesIncludeRisky", () => {
  it("is true when any choice is risky", () => {
    expect(
      choicesIncludeRisky([
        { id: "a", text: "Leap", isRisky: true },
        { id: "b", text: "Wait", isRisky: false },
      ]),
    ).toBe(true);
    expect(choicesIncludeRisky([{ id: "b", text: "Wait", isRisky: false }])).toBe(false);
  });
});

describe("riskyChoiceDetail", () => {
  const riskyNoStory = { id: "a", text: "Leap", isRisky: true as const };
  const riskyWithStory = {
    id: "b",
    text: "Leap",
    isRisky: true as const,
    riskReason: "The clerk will remember your tone.",
  };

  it("prefers in-world riskReason when present", () => {
    expect(riskyChoiceDetail(riskyWithStory, "both", "key_moments", "hardcore")).toBe(
      "The clerk will remember your tone.",
    );
  });

  it("falls back to settings when riskReason is missing", () => {
    const detail = riskyChoiceDetail(riskyNoStory, "both", "key_moments", "hardcore");
    expect(detail).toContain("d20");
    expect(detail).toContain("hardcore");
  });

  it("is honest when dice are off", () => {
    const detail = riskyChoiceDetail(riskyNoStory, "adventure", "off", "forgiving");
    expect(detail).toContain("Dice are turned off");
    expect(detail).not.toContain("d20 roll because");
  });

  it("notes relationship mode without inventing rolls", () => {
    const detail = riskyChoiceDetail(riskyNoStory, "relationship", "frequent", "forgiving");
    expect(detail).toContain("relationships");
    expect(detail).toContain("not part of play");
  });
});

describe("riskyFooterLegend", () => {
  it("differs when dice are off", () => {
    expect(riskyFooterLegend("adventure", "off")).toContain("dice are off");
    expect(riskyFooterLegend("both", "frequent")).toContain("d20");
  });
});
