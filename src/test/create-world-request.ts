import {
  createWorldRequestSchema,
  DEFAULT_WORLD_SETTINGS,
  type CreateWorldRequest,
  type WorldSettings,
} from "@/contracts";
import { TEST_TRAITS } from "@/features/creator/test-traits";
import { generateWorldTitle } from "@/world-title/generate";

/** Valid create-world body for server tests. */
export function testCreateWorldRequest(
  overrides: Partial<CreateWorldRequest> = {},
  settings: Partial<WorldSettings> = {},
): CreateWorldRequest {
  const preset = overrides.preset ?? "low_magic_frontier";
  const titleSeed = overrides.titleSeed ?? 1;
  return createWorldRequestSchema.parse({
    requestId: crypto.randomUUID(),
    preset,
    titleSeed,
    title: overrides.title ?? generateWorldTitle(preset, titleSeed),
    character: {
      name: "Ansel Birch",
      bio: "A retired bell-founder.",
      traits: [...TEST_TRAITS],
    },
    openingPremise: null,
    premiseMode: "surprise",
    premiseHookType: null,
    centralConflict: "You must earn trust before anyone shares what they know.",
    settings: { ...DEFAULT_WORLD_SETTINGS, ...settings },
    ...overrides,
  });
}
