import { describe, expect, it } from "vitest";
import type { Npc, StateChange } from "@/contracts";
import { npcForStateChange, stateChangePillClassName } from "./state-change-pill-style";

const mara: Npc = {
  id: "b0000000-0000-4000-8000-000000000001",
  name: "Mara Pell",
  role: "Ferry-keeper",
  colorIndex: 0,
  relationshipScore: 1,
  relationshipLabel: "Wary",
  affectionScore: 0,
  jealousyScore: 0,
  whoSummary: null,
  lastInteraction: null,
  knownFacts: [],
  coreTraits: null,
  appearancePrompt: null,
  referenceImageUrl: null,
  inScene: false,
  isLoveInterest: true,
  isActive: true,
  factionName: null,
};

const dunstan: Npc = {
  ...mara,
  id: "b0000000-0000-4000-8000-000000000002",
  name: "Dunstan Orr",
  role: "Toll clerk",
  colorIndex: 1,
  isLoveInterest: false,
};

describe("npcForStateChange", () => {
  it("matches NPCs by name for meet and relationship changes", () => {
    const npcs = [mara, dunstan];
    expect(
      npcForStateChange({ kind: "npc_met", name: "Dunstan Orr", role: "Toll clerk" }, npcs),
    ).toBe(dunstan);
    expect(
      npcForStateChange({ kind: "relationship", name: "mara pell", delta: 1, label: "Wary" }, npcs),
    ).toBe(mara);
    expect(npcForStateChange({ kind: "location", name: "Dock" }, npcs)).toBeUndefined();
  });
});

describe("stateChangePillClassName", () => {
  it("keeps neutral chrome when no NPC match", () => {
    const change: StateChange = { kind: "item_gained", name: "Key", quantity: 1 };
    expect(stateChangePillClassName(change, undefined)).toContain("border-line");
    expect(stateChangePillClassName(change, undefined)).not.toContain("text-npc-");
  });

  it("adds portrait NPC tint and meet emphasis for npc_met", () => {
    const change: StateChange = {
      kind: "npc_met",
      name: "Dunstan Orr",
      role: "Toll clerk",
    };
    const classes = stateChangePillClassName(change, dunstan);
    expect(classes).toContain("text-npc-1");
    expect(classes).toContain("portrait-play:border-current/40");
    expect(classes).toContain("portrait-play:motion-safe:animate-npc-met-emphasis");
    expect(classes).toContain("portrait-play:font-serif");
  });

  it("tints relationship pills without meet animation", () => {
    const change: StateChange = {
      kind: "relationship",
      name: "Mara Pell",
      delta: 1,
      label: "Wary",
    };
    const classes = stateChangePillClassName(change, mara);
    expect(classes).toContain("text-npc-0");
    expect(classes).toContain("portrait-play:bg-current/10");
    expect(classes).not.toContain("animate-npc-met-emphasis");
  });
});
