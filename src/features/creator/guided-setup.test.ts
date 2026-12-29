import { describe, expect, it } from "vitest";
import { ROMANCE_ACADEMY_PRESET_IDS, ROMANCE_ACADEMY_PRESETS, PRESETS } from "./options";
import { ROMANCE_GUIDED_STEPS, ROMANCE_V2_UPCOMING } from "./guided-setup";
import { newRomanceGuidedDraft, romanceGuidedDraftHasProgress } from "./draft";

describe("romance guided setup", () => {
  it("lists six academy presets with fiction blurbs", () => {
    expect(ROMANCE_ACADEMY_PRESET_IDS).toHaveLength(6);
    expect(ROMANCE_ACADEMY_PRESETS).toHaveLength(6);
    for (const preset of ROMANCE_ACADEMY_PRESETS) {
      expect(preset.description.length).toBeGreaterThan(10);
      expect(preset.presetRuleDefaults.storyMode).toBe("relationship");
    }
    expect(PRESETS.some(({ value }) => value === "low_magic_frontier")).toBe(true);
    expect(ROMANCE_ACADEMY_PRESETS.some(({ value }) => value === "low_magic_frontier")).toBe(false);
  });

  it("orders the seven active wizard steps with Inspired By first", () => {
    expect(ROMANCE_GUIDED_STEPS.map(({ step }) => step)).toEqual([
      "inspired_by",
      "branch_world",
      "world",
      "story",
      "character",
      "rules",
      "premise",
    ]);
  });

  it("names remaining v2 slices after Branch world", () => {
    expect(ROMANCE_V2_UPCOMING.map(({ id }) => id)).toEqual([
      "cast_scope",
      "shared_coop",
      "twist_reveal",
    ]);
  });

  it("starts on starlight academy and detects saved progress", () => {
    const fresh = newRomanceGuidedDraft();
    expect(fresh.preset).toBe("starlight_academy");
    expect(romanceGuidedDraftHasProgress(fresh)).toBe(false);
    expect(romanceGuidedDraftHasProgress({ ...fresh, name: "Mira" })).toBe(true);
  });
});
