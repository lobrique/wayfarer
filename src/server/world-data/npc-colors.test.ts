import { describe, expect, it } from "vitest";
import { assignColorIndex, inferLoveInterest, mainLoveInterestSlots } from "./npc-colors";

describe("assignColorIndex", () => {
  it("keeps love interests on distinct indices for triangle worlds", () => {
    const mode = "triangle" as const;
    expect(mainLoveInterestSlots(mode)).toBe(2);
    const first = assignColorIndex([], true, mode);
    const second = assignColorIndex([{ colorIndex: first, isLoveInterest: true }], true, mode);
    expect(first).not.toBe(second);
    expect([first, second].sort()).toEqual([0, 1]);
  });

  it("does not reuse a main color for another main in single mode", () => {
    const mode = "single" as const;
    const first = assignColorIndex([], true, mode);
    const second = assignColorIndex([{ colorIndex: first, isLoveInterest: true }], true, mode);
    expect(second).not.toBe(first);
  });

  it("is stable for the same insert order", () => {
    const rows = [{ colorIndex: 0, isLoveInterest: true }];
    expect(assignColorIndex(rows, false, "single")).toBe(1);
    expect(assignColorIndex(rows, false, "single")).toBe(1);
  });
});

describe("inferLoveInterest", () => {
  it("reads explicit flags before role heuristics", () => {
    expect(inferLoveInterest("Innkeeper", true)).toBe(true);
    expect(inferLoveInterest("Love interest", false)).toBe(false);
    expect(inferLoveInterest("Your love interest at the inn")).toBe(true);
  });
});
