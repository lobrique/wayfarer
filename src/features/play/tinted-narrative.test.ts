import { describe, expect, it } from "vitest";
import type { Npc } from "@/contracts";
import {
  npcForMatchedNarrativeSegment,
  npcNameHighlightPattern,
  tintNarrative,
} from "./tinted-narrative";

function npc(overrides: Partial<Npc> & Pick<Npc, "id" | "name">): Npc {
  return {
    role: "Test",
    relationshipScore: 0,
    relationshipLabel: "Stranger",
    lastInteraction: null,
    knownFacts: [],
    isActive: true,
    coreTraits: null,
    appearancePrompt: null,
    referenceImageUrl: null,
    colorIndex: 0,
    whoSummary: null,
    inScene: false,
    isLoveInterest: false,
    affectionScore: 0,
    jealousyScore: 0,
    factionName: null,
    ...overrides,
  };
}

function highlightedNpcIds(text: string, npcs: readonly Npc[]): string[] {
  const nodes = tintNarrative(text, npcs, () => {});
  return nodes.flatMap((node) =>
    typeof node === "object" &&
    node !== null &&
    "props" in node &&
    typeof node.props === "object" &&
    node.props !== null &&
    "data-testid" in node.props &&
    typeof node.props["data-testid"] === "string"
      ? [node.props["data-testid"].replace(/^npc-name-/, "")]
      : [],
  );
}

describe("npcNameHighlightPattern", () => {
  it("does not match an NPC name inside a longer word", () => {
    const guide = npc({ id: "guide-id", name: "Guide" });
    const re = npcNameHighlightPattern([guide]);
    expect("misguided".match(re)).toBeNull();
  });

  it("prefers longer names when overlapping", () => {
    const shortNpc = npc({ id: "mara", name: "Mara" });
    const longNpc = npc({ id: "mara-pell", name: "Mara Pell" });
    const re = npcNameHighlightPattern([shortNpc, longNpc]);
    const match = re.exec("Say Mara Pell hello");
    expect(match?.[1]).toBe("Mara Pell");
  });
});

describe("npcForMatchedNarrativeSegment", () => {
  it("rejects lowercase guide when the NPC is Guide", () => {
    const guide = npc({ id: "guide-id", name: "Guide" });
    expect(npcForMatchedNarrativeSegment([guide], "guide")).toBeUndefined();
    expect(npcForMatchedNarrativeSegment([guide], "Guide")).toBe(guide);
  });

  it("accepts case variants of multi-letter proper names", () => {
    const xaren = npc({ id: "xaren-id", name: "Xaren" });
    expect(npcForMatchedNarrativeSegment([xaren], "Xaren")).toBe(xaren);
    expect(npcForMatchedNarrativeSegment([xaren], "XAREN")).toBe(xaren);
  });
});

describe("tintNarrative", () => {
  it("does not tint the verb guide when a dead NPC is named Guide", () => {
    const guide = npc({ id: "guide-id", name: "Guide", isActive: false });
    expect(highlightedNpcIds("They sent someone to guide you along the path.", [guide])).toEqual(
      [],
    );
  });

  it("tints standalone Xaren in prose", () => {
    const xaren = npc({ id: "xaren-id", name: "Xaren" });
    expect(highlightedNpcIds("Xaren watches from the ridge while you approach.", [xaren])).toEqual([
      "xaren-id",
    ]);
  });

  it("still tints Guide when the narrative uses the proper name", () => {
    const guide = npc({ id: "guide-id", name: "Guide" });
    expect(highlightedNpcIds("Guide waits at the crossroads.", [guide])).toEqual(["guide-id"]);
  });
});
