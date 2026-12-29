import { DEFAULT_WORLD_SETTINGS } from "@/contracts";
import { describe, expect, it } from "vitest";
import { presetSettings } from "@/features/creator/options";
import { changedRuleKeys, hasChangedRules, resetRulesPatch } from "./preset-diff";

describe("preset rule diff", () => {
  const cozy = presetSettings("modern_slice_of_life");

  it("marks defaults as unchanged", () => {
    expect(hasChangedRules("modern_slice_of_life", cozy)).toBe(false);
    expect(changedRuleKeys("modern_slice_of_life", cozy)).toEqual([]);
  });

  it("tracks a single edit", () => {
    const edited = { ...cozy, consequences: "hardcore" as const };
    expect(changedRuleKeys("modern_slice_of_life", edited)).toEqual(["consequences"]);
  });

  it("builds a patch that restores only differing fields", () => {
    const edited = {
      ...DEFAULT_WORLD_SETTINGS,
      tone: "Gritty & Noir",
      consequences: "hardcore" as const,
    };
    expect(resetRulesPatch("low_magic_frontier", edited)).toEqual({
      tone: DEFAULT_WORLD_SETTINGS.tone,
      consequences: DEFAULT_WORLD_SETTINGS.consequences,
      storyMode: "adventure",
      magicTechLevel: 25,
    });
  });
});
