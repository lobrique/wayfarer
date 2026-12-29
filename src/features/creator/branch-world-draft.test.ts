import { describe, expect, it } from "vitest";
import { newRomanceGuidedDraft } from "./draft";
import { selectBranchSource, setBranchWorldMode } from "./branch-world-draft";

const sampleWorld = {
  id: "00000000-0000-4000-8000-000000000099",
  title: "Lantern Court",
  preset: "rose_hall_university" as const,
  genre: "Academy",
  currentLocation: "Quad",
  currentTimeLabel: "Day 2, dusk",
  turnCount: 3,
  ending: null,
  bannerSeed: 42,
  lastTeaser: "Roses lingered on the lintel.",
  centralConflict: "A courtesy duel may shatter a truce.",
  storyMode: "relationship" as const,
  lastPlayedAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
  characterName: "Mira",
};

describe("branch-world draft", () => {
  it("clears fork fields when returning to fresh", () => {
    let draft = setBranchWorldMode(newRomanceGuidedDraft(), "fork");
    draft = selectBranchSource(draft, sampleWorld);
    expect(draft.preset).toBe("rose_hall_university");
    draft = setBranchWorldMode(draft, "fresh");
    expect(draft.branchWorld.sourceWorldId).toBeNull();
    expect(draft.branchWorld.whatIf).toBeNull();
  });
});
