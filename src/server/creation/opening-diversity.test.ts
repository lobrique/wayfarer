import { describe, expect, it } from "vitest";
import type { GeneratedWorld } from "@/contracts/server";
import { testCreateWorldRequest } from "@/test/create-world-request";
import { openingPrompt, worldPrompt } from "./prompts";

const sampleWorld: GeneratedWorld = {
  title: "Sample",
  genre: "Drama",
  currentLocation: "Hall",
  currentTimeLabel: "Day 1, morning",
  playerStatus: "Well",
  bible: {
    premise: "A term begins.",
    setting: "A campus on a hill.",
    rules: ["Honesty matters."],
    locations: [{ name: "Hall", description: "Stone steps." }],
    hiddenPlot: null,
  },
  npcs: [
    {
      name: "Rae",
      role: "Student",
      relationshipScore: 0,
      relationshipLabel: "Stranger",
      knownFacts: [{ text: "Carries a sketchbook.", isSecret: false }],
    },
  ],
  inventory: [{ name: "Bag", description: "", quantity: 1, isKeyItem: false }],
  factions: [{ name: "House A", score: 0, standingLabel: "Unknown", notes: "" }],
};

describe("opening diversity prompts", () => {
  it("asks for varied opening hooks on every world", () => {
    const request = testCreateWorldRequest({}, { loveInterestMode: "single" });
    const { user } = openingPrompt(request, sampleWorld);
    expect(user).toContain("Opening hook variety");
    expect(user).toContain('Do not start every opening with "You wake"');
  });

  it("omits multi-romance cast rules for a single love interest", () => {
    const request = testCreateWorldRequest({}, { loveInterestMode: "single" });
    const { system } = worldPrompt(request);
    expect(system).not.toContain("Multi-romance cast");
    expect(openingPrompt(request, sampleWorld).user).not.toContain("Opening scene (multi-romance)");
  });

  it("requires distinct cast hooks in world_bible for triangle worlds", () => {
    const request = testCreateWorldRequest({}, { loveInterestMode: "triangle" });
    const { system } = worldPrompt(request);
    expect(system).toContain("Multi-romance cast");
    expect(system).toContain("isLoveInterest set to true");
    expect(system).toContain("gossip-about-a-man");
    expect(system).toContain("Cast naming (required)");
    expect(system).toContain("near-homophone");
    expect(system).toContain("gossip about the same offstage crush");
  });

  it("extends opening scene instructions for harem worlds", () => {
    const request = testCreateWorldRequest({}, { loveInterestMode: "harem" });
    const { user } = openingPrompt(request, sampleWorld);
    expect(user).toContain("Opening scene (multi-romance)");
    expect(user).toContain("two friends discussing a guy and a professor");
    expect(user).toContain("Opening names");
    expect(user).toContain("exact full name from the People list");
    expect(user).toContain("sound-alike name");
  });

  it("asks opening to use exact NPC names even for single-romance worlds", () => {
    const request = testCreateWorldRequest({}, { loveInterestMode: "single" });
    const { user } = openingPrompt(request, sampleWorld);
    expect(user).toContain("Opening names");
    expect(user).not.toContain("sound-alike name");
  });

  it("adds courtyard benchmark guardrails for qa_anime_courtyard", () => {
    const request = testCreateWorldRequest({ preset: "qa_anime_courtyard" });
    const { user } = openingPrompt(request, sampleWorld);
    expect(user).toContain("anime courtyard benchmark");
    expect(user).toContain("Do not default to a dorm-room hangover");
  });
});
