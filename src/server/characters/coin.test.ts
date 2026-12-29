import { describe, expect, it } from "vitest";
import { applyCoinDelta } from "./coin";

describe("applyCoinDelta", () => {
  it("never drops below zero", () => {
    expect(applyCoinDelta(2, -5)).toEqual({ balance: 0, applied: -2 });
  });

  it("applies positive deltas", () => {
    expect(applyCoinDelta(1, 4)).toEqual({ balance: 5, applied: 4 });
  });
});
