import { describe, expect, it } from "vitest";
import type { WorldBible } from "@/contracts/server";
import { buildIllustrationBrief } from "./brief-builder";

const bible: WorldBible = {
  premise: "Scholars race to recover a comet chart before the term ends.",
  setting: "A cliffside observatory above a foggy harbor.",
  rules: ["The tide decides when ships may leave."],
  locations: [{ name: "Star Pier", description: "Lanterns on wet stone." }],
  hiddenPlot: null,
};

describe("buildIllustrationBrief", () => {
  it("builds fiction-safe briefs without hidden plot fields", () => {
    const brief = buildIllustrationBrief("world_intro", {
      preset: "starlight_academy",
      tone: "Cozy & Relaxed",
      bible,
      locationLabel: "Star Pier",
      npcs: [
        { id: "11111111-1111-4111-8111-111111111111", role: "Archivist", isLoveInterest: true },
      ],
    });
    expect(brief.beatId).toBe("world_intro");
    expect(brief.setting).toContain("Star Pier");
    expect(brief.cast[0]).toMatchObject({ roleLabel: "Archivist" });
    expect(JSON.stringify(brief)).not.toMatch(/hidden|antagonist|clue/i);
  });

  it("uses a neutral meeting cast when no npcs exist yet", () => {
    const brief = buildIllustrationBrief("first_meeting", {
      preset: "custom",
      tone: "Grounded & Literary",
      bible,
      locationLabel: "Harbor Steps",
      npcs: [],
    });
    expect(brief.beatType).toBe("first_meeting");
    expect(brief.cast).toEqual([{ roleLabel: "A stranger met on the road" }]);
  });
});
