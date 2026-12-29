import { describe, expect, it } from "vitest";
import { generatePremisePreview } from "./generate-premise-preview";
import { generatePremisePolish } from "./generate-premise-polish";
import { testCreateWorldRequest } from "@/test/create-world-request";
import { createFakeModelProvider } from "@/server/model/fake";

describe("premise preview", () => {
  const base = () => {
    const request = testCreateWorldRequest();
    return {
      preset: request.preset,
      settings: request.settings,
      seed: 2,
      character: {
        name: request.character.name,
        bio: request.character.bio,
        goal: request.character.goal ?? "",
        fear: request.character.fear ?? "",
      },
    };
  };

  it("returns a single surprise premise", async () => {
    const preview = await generatePremisePreview(
      { ...base(), variant: "single" },
      createFakeModelProvider(),
    );
    expect(preview.variant).toBe("single");
    if (preview.variant === "single") {
      expect(preview.premise.length).toBeGreaterThan(10);
      expect(preview.centralConflict.length).toBeGreaterThan(5);
    }
  });

  it("returns three pick-from-three options", async () => {
    const preview = await generatePremisePreview(
      { ...base(), variant: "triple" },
      createFakeModelProvider(),
    );
    expect(preview.variant).toBe("triple");
    if (preview.variant === "triple") {
      expect(preview.options).toHaveLength(3);
    }
  });

  it("polishes a draft premise", async () => {
    const polished = await generatePremisePolish(
      { ...base(), draftPremise: "The bell rings under the lake." },
      createFakeModelProvider(),
    );
    expect(polished.premise).toContain("bell");
  });
});
