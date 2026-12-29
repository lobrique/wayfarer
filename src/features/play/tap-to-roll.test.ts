import type { RollResult } from "@/contracts";
import { describe, expect, it } from "vitest";
import {
  pendingSceneStatus,
  rollOutcomeAfterTap,
  shouldBufferNarration,
} from "./tap-to-roll";

const sampleRoll: RollResult = {
  attempt: "Test",
  d20: 14,
  modifiers: [{ source: "trait", label: "Silver-Tongued", value: 2 }],
  total: 16,
  dc: 16,
  tier: "clean_success",
};

describe("shouldBufferNarration", () => {
  it("buffers when tap to roll is on and the roll is not revealed yet", () => {
    expect(shouldBufferNarration(true, sampleRoll, false)).toBe(true);
  });

  it("does not buffer after reveal or when tap to roll is off", () => {
    expect(shouldBufferNarration(true, sampleRoll, true)).toBe(false);
    expect(shouldBufferNarration(false, sampleRoll, false)).toBe(false);
    expect(shouldBufferNarration(true, null, false)).toBe(false);
  });
});

describe("rollOutcomeAfterTap", () => {
  it("returns the same formatted outcome for every tap after the first", () => {
    const first = rollOutcomeAfterTap(sampleRoll, 1);
    const second = rollOutcomeAfterTap(sampleRoll, 2);
    const third = rollOutcomeAfterTap(sampleRoll, 5);
    expect(first).toMatch(/d20 \(14\)/);
    expect(second).toBe(first);
    expect(third).toBe(first);
  });

  it("returns null before the first tap", () => {
    expect(rollOutcomeAfterTap(sampleRoll, 0)).toBeNull();
  });
});

describe("pendingSceneStatus", () => {
  it("asks for a roll reveal before showing narration", () => {
    expect(pendingSceneStatus(true, sampleRoll, false, 120)).toContain("Tap to reveal");
  });

  it("shows checking copy when there is no roll yet", () => {
    expect(pendingSceneStatus(true, null, false, 0)).toBe("Checking your action…");
  });
});