import { describe, expect, it } from "vitest";
import { worldSettingsSchema } from "@/contracts";
import { presetOption, presetSettings } from "./options";
import {
  QA_ANIME_COURTYARD_BENCHMARK_PARAM,
  QA_GENRE_TEST_PRESET_IDS,
  parseRomanceBenchmarkPreset,
} from "./qa-genre-presets";
import { newRomanceGuidedBenchmarkDraft } from "./draft";

describe("QA genre test presets", () => {
  it("defines one anime courtyard benchmark with harem defaults", () => {
    expect(QA_GENRE_TEST_PRESET_IDS).toEqual(["qa_anime_courtyard"]);
    const preset = presetOption("qa_anime_courtyard");
    expect(preset.label).toMatch(/^QA ·/);
    const settings = presetSettings("qa_anime_courtyard");
    expect(worldSettingsSchema.parse(settings)).toEqual(settings);
    expect(settings.loveInterestMode).toBe("harem");
    expect(settings.heatLevel).toBe("fade_to_black");
    expect(settings.storyMode).toBe("relationship");
  });

  it("parses the romance benchmark query param", () => {
    expect(parseRomanceBenchmarkPreset(QA_ANIME_COURTYARD_BENCHMARK_PARAM)).toBe(
      "qa_anime_courtyard",
    );
    expect(parseRomanceBenchmarkPreset("starlight_academy")).toBeNull();
  });

  it("seeds wide ensemble cast scope for the courtyard benchmark", () => {
    const draft = newRomanceGuidedBenchmarkDraft("qa_anime_courtyard");
    expect(draft.preset).toBe("qa_anime_courtyard");
    expect(draft.settings.loveInterestMode).toBe("harem");
    expect(draft.castScope).toMatchObject({
      castSize: "wide",
      pov: "ensemble_threads",
      scope: "campus",
    });
  });
});
