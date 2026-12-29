import { describe, expect, it } from "vitest";
import { TONE_PRESET_DESCRIPTIONS, TONE_PRESETS } from "./settings";

describe("TONE_PRESET_DESCRIPTIONS", () => {
  it("covers every preset with a non-empty one-liner", () => {
    for (const preset of TONE_PRESETS) {
      expect(TONE_PRESET_DESCRIPTIONS[preset]?.trim().length).toBeGreaterThan(10);
    }
  });
});
