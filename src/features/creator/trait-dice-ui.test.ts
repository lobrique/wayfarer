import { describe, expect, it } from "vitest";
import { showTraitDiceUi } from "./trait-dice-ui";

describe("showTraitDiceUi", () => {
  it("hides modifiers for narrative-only or dice-off worlds", () => {
    expect(
      showTraitDiceUi({ mechanicsMode: "narrative_only", rngFrequency: "off" }),
    ).toBe(false);
    expect(
      showTraitDiceUi({ mechanicsMode: "narrative_only", rngFrequency: "key_moments" }),
    ).toBe(false);
    expect(showTraitDiceUi({ mechanicsMode: "full_rpg", rngFrequency: "off" })).toBe(false);
  });

  it("shows modifiers when full RPG dice are enabled", () => {
    expect(
      showTraitDiceUi({ mechanicsMode: "full_rpg", rngFrequency: "key_moments" }),
    ).toBe(true);
    expect(showTraitDiceUi({ mechanicsMode: "full_rpg", rngFrequency: "frequent" })).toBe(true);
  });
});