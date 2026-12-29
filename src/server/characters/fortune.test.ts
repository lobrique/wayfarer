import { describe, expect, it } from "vitest";
import { flawFortunePool, fortuneBalanceForTurn } from "./fortune";

describe("flawFortunePool", () => {
  it("counts only flaw traits", () => {
    expect(flawFortunePool([{ type: "strength" }, { type: "flaw" }, { type: "flaw" }])).toBe(2);
  });
});

describe("fortuneBalanceForTurn", () => {
  const last = new Date("2026-01-02T22:00:00.000Z");

  it("refills to the flaw pool on a new UTC day", () => {
    expect(fortuneBalanceForTurn(0, 2, last, new Date("2026-01-03T01:00:00.000Z"))).toBe(2);
  });

  it("keeps the remaining balance on the same day", () => {
    expect(fortuneBalanceForTurn(1, 2, last, new Date("2026-01-02T23:00:00.000Z"))).toBe(1);
  });

  it("returns zero when there are no flaws", () => {
    expect(fortuneBalanceForTurn(3, 0, last, new Date("2026-01-03T01:00:00.000Z"))).toBe(0);
  });
});
