import { describe, expect, it } from "vitest";
import type { Npc } from "@/contracts";
import { npcsInSceneForCast } from "./scene-cast-roster";

function npc(partial: Partial<Npc> & Pick<Npc, "name">): Npc {
  const { name, ...rest } = partial;
  return {
    id: crypto.randomUUID(),
    name,
    role: partial.role ?? "Role",
    relationshipScore: 0,
    relationshipLabel: "Neutral",
    affectionScore: 0,
    jealousyScore: 0,
    isLoveInterest: false,
    isActive: true,
    inScene: false,
    whoSummary: null,
    lastInteraction: null,
    knownFacts: [],
    factionName: null,
    colorIndex: 0,
    coreTraits: null,
    appearancePrompt: null,
    referenceImageUrl: null,
    ...rest,
  };
}

describe("npcsInSceneForCast", () => {
  it("returns active in-scene NPCs sorted by name", () => {
    const roster = npcsInSceneForCast([
      npc({ name: "Zed", inScene: true }),
      npc({ name: "Amy", inScene: true }),
      npc({ name: "Cal", inScene: false }),
      npc({ name: "Ben", inScene: true, isActive: false }),
    ]);
    expect(roster.map((row) => row.name)).toEqual(["Amy", "Zed"]);
  });
});
