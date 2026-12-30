import { describe, expect, it } from "vitest";
import type { Scene } from "@/contracts";
import {
  collapsedScenesSummary,
  partitionLoadedScenes,
  PORTRAIT_COMPACT_MIN_LOADED_SCENES,
  PORTRAIT_KEEP_EXPANDED_SCENES,
} from "./scene-compaction";

function scene(turnNumber: number): Scene {
  return {
    id: `s-${turnNumber}`,
    turnNumber,
    userAction: null,
    roll: null,
    narrativeText: "text",
    changes: [],
    choices: [],
    createdAt: "2026-01-01T00:00:00.000Z",
  };
}

describe("partitionLoadedScenes", () => {
  it("does not compact when at or below the minimum loaded count", () => {
    const scenes = Array.from({ length: PORTRAIT_COMPACT_MIN_LOADED_SCENES }, (_, i) =>
      scene(i),
    );
    const part = partitionLoadedScenes(scenes);
    expect(part.shouldCompact).toBe(false);
    expect(part.collapsed).toEqual([]);
    expect(part.expanded).toHaveLength(scenes.length);
  });

  it("keeps the latest N scenes expanded when above the minimum", () => {
    const scenes = Array.from({ length: 12 }, (_, i) => scene(i));
    const part = partitionLoadedScenes(scenes);
    expect(part.shouldCompact).toBe(true);
    expect(part.collapsed.map((s) => s.turnNumber)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(part.expanded.map((s) => s.turnNumber)).toEqual([8, 9, 10, 11]);
    expect(part.expanded).toHaveLength(PORTRAIT_KEEP_EXPANDED_SCENES);
  });

  it("respects custom thresholds", () => {
    const scenes = [scene(0), scene(1), scene(2), scene(3), scene(4)];
    const part = partitionLoadedScenes(scenes, { keepExpanded: 2, compactWhenAbove: 3 });
    expect(part.shouldCompact).toBe(true);
    expect(part.collapsed.map((s) => s.turnNumber)).toEqual([0, 1, 2]);
    expect(part.expanded.map((s) => s.turnNumber)).toEqual([3, 4]);
  });
});

describe("collapsedScenesSummary", () => {
  it("summarizes a turn range", () => {
    expect(collapsedScenesSummary([scene(1), scene(2), scene(3)])).toBe(
      "Earlier scenes · Turns 1–3",
    );
  });

  it("summarizes a single turn", () => {
    expect(collapsedScenesSummary([scene(5)])).toBe("Earlier scene · Turn 5");
  });
});