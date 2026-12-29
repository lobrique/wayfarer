import { describe, expect, it } from "vitest";
import { traitsForPreset } from "./trait-pools";
import { shuffleTraitOffer } from "./trait-shuffle";

describe("shuffleTraitOffer", () => {
  it("keeps selected traits when the offer changes", () => {
    const pool = traitsForPreset("low_magic_frontier");
    const selected = [pool.strengths[0]!];
    const first = shuffleTraitOffer(pool.strengths, pool.flaws, 1, selected, {
      strength: 3,
      flaw: 2,
    });
    const second = shuffleTraitOffer(pool.strengths, pool.flaws, 99, selected, {
      strength: 3,
      flaw: 2,
    });
    expect(first.strengths.some((trait) => trait.id === selected[0]!.id)).toBe(true);
    expect(second.strengths.some((trait) => trait.id === selected[0]!.id)).toBe(true);
    expect(first.strengths.map((t) => t.id)).not.toEqual(second.strengths.map((t) => t.id));
  });
});
