import { describe, expect, it } from "vitest";
import { normalizeEndingReason, normalizeStateDiffEnding } from "./normalize-ending";

describe("normalizeEndingReason", () => {
  it.each([
    ["none", null],
    ["NONE", null],
    ["  n/a  ", null],
    ["na", null],
    ["null", null],
    ["-", null],
    ["", null],
    ["  ", null],
    ["ab", null],
    ["Victory", "Victory"],
    ["  The hero falls  ", "The hero falls"],
  ])("maps %j to %j", (input, expected) => {
    expect(normalizeEndingReason(input)).toBe(expected);
  });
});

describe("normalizeStateDiffEnding", () => {
  it("drops placeholder endings", () => {
    expect(normalizeStateDiffEnding({ reason: "none" })).toBeNull();
    expect(normalizeStateDiffEnding(null)).toBeNull();
    expect(normalizeStateDiffEnding({ reason: "Story complete" })).toEqual({
      reason: "Story complete",
    });
  });
});
