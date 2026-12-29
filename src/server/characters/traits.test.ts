import { describe, expect, it } from "vitest";
import { createWorldRequestSchema } from "@/contracts";
import { entryFromPool } from "@/features/creator/draft";
import { poolTraitByName } from "@/features/creator/trait-pools";
import { TEST_TRAITS } from "@/features/creator/test-traits";
import { assertValidCharacterTraits } from "./validate-traits";

describe("assertValidCharacterTraits", () => {
  const base = createWorldRequestSchema.parse({
    requestId: crypto.randomUUID(),
    preset: "custom",
    title: "The Quiet Hour",
    titleSeed: 0,
    character: { name: "Ansel Birch", bio: "", traits: [...TEST_TRAITS] },
    openingPremise: null,
    premiseMode: "surprise",
    centralConflict: "Ordinary days hide a sharper tension.",
    settings: {
      tone: "Grounded & Literary",
      structure: "open_sandbox",
      consequences: "realistic",
      turnLength: "snappy",
      turnLengthAdaptive: false,
      rngFrequency: "key_moments",
      tapToRoll: false,
      modelUsageStop: "balanced",
      toneCustom: null,
      magicTechLevel: 50,
    },
  });

  it("accepts pool traits that match the pack", () => {
    expect(() => assertValidCharacterTraits(base)).not.toThrow();
  });

  it("rejects tampered pool rows", () => {
    const observant = poolTraitByName("Observant")!;
    const tampered = entryFromPool(observant);
    tampered.modifier = -2;
    const bad = {
      ...base,
      character: { ...base.character, traits: [tampered, TEST_TRAITS[1]] },
    };
    expect(() => assertValidCharacterTraits(bad)).toThrow(/pool/i);
  });

  it("rejects custom traits with tags outside the enum", () => {
    const parsed = createWorldRequestSchema.safeParse({
      ...base,
      character: {
        ...base.character,
        traits: [
          {
            traitId: null,
            name: "Odd",
            type: "strength",
            rollTags: ["not-a-tag"],
            modifier: 2,
            npcReaction: "x",
            downside: "y",
            isCustom: true,
          },
          TEST_TRAITS[1],
        ],
      },
    });
    expect(parsed.success).toBe(false);
  });
});
