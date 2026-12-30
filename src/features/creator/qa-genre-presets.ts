import type { WorldPreset } from "@/contracts";
import { PRESETS, ROMANCE_ACADEMY_PRESETS, type PresetOption } from "./options";

/**
 * Genre benchmarks for coordinator QA (portfolio-safe fiction, clearly labeled in the UI).
 *
 * To add a sibling (space academy, alien invasion, etc.):
 * 1. Add a `qa_*` id to `worldPresetSchema` in `src/contracts/settings.ts` and run `pnpm db:generate`.
 * 2. Append a {@link PresetOption} to `PRESETS` in `options.ts` (rule defaults, traits, blurb).
 * 3. Register the id here in {@link QA_GENRE_TEST_PRESET_IDS}.
 * 4. Fill preset pack stubs: `preset-scenes.ts`, `world-title/pools.ts`, `trait-pools.ts`,
 *    `server/creation/prompts.ts`, `server/illustration/brief-builder.ts`, optional `premise-rolls.ts` flavor.
 * 5. Optional: extend {@link newRomanceGuidedBenchmarkDraft} cast-scope defaults for the genre.
 */
export const QA_GENRE_TEST_PRESET_IDS = [
  "qa_anime_courtyard",
] as const satisfies readonly WorldPreset[];

export type QaGenreTestPreset = (typeof QA_GENRE_TEST_PRESET_IDS)[number];

export function isQaGenreTestPreset(preset: WorldPreset): preset is QaGenreTestPreset {
  return (QA_GENRE_TEST_PRESET_IDS as readonly WorldPreset[]).includes(preset);
}

/** QA benchmarks first, then shipping academy presets (mobile list scroll). */
export const ROMANCE_GUIDED_PRESETS: readonly PresetOption[] = [
  ...PRESETS.filter((preset) =>
    (QA_GENRE_TEST_PRESET_IDS as readonly WorldPreset[]).includes(preset.value),
  ),
  ...ROMANCE_ACADEMY_PRESETS,
];

export const QA_ANIME_COURTYARD_BENCHMARK_PARAM = "qa_anime_courtyard" as const;

export function parseRomanceBenchmarkPreset(
  raw: string | string[] | undefined,
): QaGenreTestPreset | null {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (value === QA_ANIME_COURTYARD_BENCHMARK_PARAM) return value;
  return null;
}
