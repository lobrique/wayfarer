import { describe, expect, it } from "vitest";
import type { Faction, Npc } from "@/contracts";
import { npcAffinityBandClass } from "./npc-affinity-band";
import { meterAxisLabel } from "./npc-meter-label";
import { resolveNpcFactionStanding } from "./npc-faction-standing";
import { partitionNpcs } from "./partition-npcs";

const factions: Faction[] = [
  {
    id: "d0000000-0000-4000-8000-000000000001",
    name: "Docks",
    score: 0,
    standingLabel: "Unknown",
    notes: "",
  },
  {
    id: "d0000000-0000-4000-8000-000000000002",
    name: "River Toll Office",
    score: -2,
    standingLabel: "Suspicious",
    notes: "",
  },
];

function npc(overrides: Partial<Npc> & Pick<Npc, "name">): Npc {
  return {
    id: "b0000000-0000-4000-8000-000000000001",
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

describe("partitionNpcs", () => {
  it("groups in-scene active NPCs under others, inactive last", () => {
    const groups = partitionNpcs([
      npc({ name: "Zed", inScene: false }),
      npc({ name: "Amy", inScene: true }),
      npc({ name: "Ben", inScene: false, isActive: false }),
      npc({ name: "Cal", inScene: true }),
    ]);
    expect(groups.inScene.map((row) => row.name)).toEqual(["Amy", "Cal"]);
    expect(groups.others.map((row) => row.name)).toEqual(["Zed", "Ben"]);
  });
});

describe("resolveNpcFactionStanding", () => {
  it("uses factionName when it matches a world faction", () => {
    const standing = resolveNpcFactionStanding(
      npc({ name: "Mara", factionName: "Docks", role: "Ferry-keeper" }),
      factions,
    );
    expect(standing).toEqual({
      factionName: "Docks",
      standingLabel: "Unknown",
      score: 0,
    });
  });

  it("infers toll office standing from role when factionName is unset", () => {
    const standing = resolveNpcFactionStanding(
      npc({ name: "Dunstan", role: "Toll clerk", factionName: null }),
      factions,
    );
    expect(standing?.factionName).toBe("River Toll Office");
    expect(standing?.standingLabel).toBe("Suspicious");
  });

  it("reads faction names from player-visible facts", () => {
    const standing = resolveNpcFactionStanding(
      npc({
        name: "Guide",
        role: "Local",
        knownFacts: ["The River Toll Office posted a new tariff."],
      }),
      factions,
    );
    expect(standing?.factionName).toBe("River Toll Office");
  });
});

describe("npcAffinityBandClass", () => {
  it("returns portrait-play warm and hostile bands outside neutral trust", () => {
    expect(npcAffinityBandClass(2)).toContain("portrait-play:border-accent");
    expect(npcAffinityBandClass(-3)).toContain("portrait-play:border-danger");
    expect(npcAffinityBandClass(0)).toBeUndefined();
    expect(npcAffinityBandClass(1)).toBeUndefined();
  });
});

describe("meterAxisLabel", () => {
  it("maps affection and jealousy scores to short labels", () => {
    expect(meterAxisLabel(4, "affection")).toBe("Warm");
    expect(meterAxisLabel(0, "jealousy")).toBe("Calm");
    expect(meterAxisLabel(8, "jealousy")).toBe("Burning");
  });
});
