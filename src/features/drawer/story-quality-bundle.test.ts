import { describe, expect, it } from "vitest";
import type { Scene } from "@/contracts";
import { buildStoryQualityBundle, type StoryQualityBundleInput } from "./story-quality-bundle";

const baseInput = {
  world: {
    title: "Low Water at Pell's Landing",
    preset: "low_magic_frontier" as const,
    genre: "Low-magic frontier",
    turnCount: 3,
    currentLocation: "River Toll Office",
    currentTimeLabel: "Day 2, morning",
    centralConflict: "The river is vanishing.",
  },
  settings: {
    storyMode: "both" as const,
    structure: "sandbox_with_plot" as const,
    consequences: "realistic" as const,
    romancePacing: "steady" as const,
    loveInterestMode: "single" as const,
    heatLevel: "fade_to_black" as const,
    turnLength: "snappy" as const,
    tone: "Grounded & Literary",
    modelUsageStop: "balanced" as const,
  },
  storySoFar: "Ines reached the toll office and learned the clerk is evasive.",
  npcs: [
    {
      id: "00000000-0000-4000-8000-000000000001",
      name: "Mara Pell",
      role: "Landing keeper",
      relationshipScore: 2,
      relationshipLabel: "Cautious ally",
      lastInteraction: null,
      knownFacts: [],
      isActive: true,
      coreTraits: null,
      appearancePrompt: null,
      referenceImageUrl: null,
      colorIndex: 0,
      whoSummary: null,
      inScene: true,
      isLoveInterest: true,
      affectionScore: 1,
      jealousyScore: 0,
      factionName: null,
    },
  ],
  factions: [],
  recentScenes: [
    {
      id: "00000000-0000-4000-8000-000000000010",
      turnNumber: 2,
      userAction: "Ask about the sluice gate",
      roll: null,
      narrativeText: "Mara hesitates, then admits the upper gate has been barred from inside.",
      choices: [{ id: "a", text: "Press for names", isRisky: false }],
      changes: [],
      createdAt: "2026-01-01T12:00:00.000Z",
    },
    {
      id: "00000000-0000-4000-8000-000000000011",
      turnNumber: 3,
      userAction: "Visit the boathouse after dark",
      roll: null,
      narrativeText: "Clay clings to the shovels. Someone has been digging, not boating.",
      choices: [],
      changes: [],
      createdAt: "2026-01-01T12:05:00.000Z",
    },
  ] satisfies Scene[],
} satisfies StoryQualityBundleInput;

describe("buildStoryQualityBundle", () => {
  it("formats world, rules, people, and recent turns without secrets", () => {
    const text = buildStoryQualityBundle(baseInput);
    expect(text).toContain("# Wayfarer story quality bundle");
    expect(text).toContain("Low Water at Pell's Landing");
    expect(text).toContain("Story mode: Both");
    expect(text).toContain("## Rolling summary");
    expect(text).toContain("Mara Pell");
    expect(text).toContain("in latest scene: yes");
    expect(text).toContain("### Turn 2");
    expect(text).toContain("Ask about the sluice gate");
    expect(text).not.toContain("hiddenPlot");
    expect(text).not.toContain("isSecret");
  });

  it("appends tester notes when provided", () => {
    const text = buildStoryQualityBundle({
      ...baseInput,
      testerNotes: "Romance flat turns 8–12",
    });
    expect(text).toContain("## Tester notes");
    expect(text).toContain("Romance flat turns 8–12");
  });

  it("truncates long narration", () => {
    const long = "x".repeat(250);
    const text = buildStoryQualityBundle({
      ...baseInput,
      recentScenes: [{ ...baseInput.recentScenes[1]!, narrativeText: long }],
    });
    expect(text).not.toContain(long);
    expect(text).toContain("…");
  });
});
