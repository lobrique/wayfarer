import { describe, expect, it } from "vitest";
import { pickDistinctPremiseHooks } from "./premise-hook-pick";

describe("pickDistinctPremiseHooks", () => {
  it("returns three unique hooks for a seed", () => {
    const hooks = pickDistinctPremiseHooks(42, 3);
    expect(hooks).toHaveLength(3);
    expect(new Set(hooks).size).toBe(3);
  });

  it("is stable for the same seed", () => {
    expect(pickDistinctPremiseHooks(7, 3)).toEqual(pickDistinctPremiseHooks(7, 3));
  });
});
