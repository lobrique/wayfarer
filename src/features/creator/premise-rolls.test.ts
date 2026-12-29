import { describe, expect, it } from "vitest";
import { rollForItPremise } from "./premise-rolls";

describe("rollForItPremise", () => {
  it("is stable for a seed and changes when the seed changes", () => {
    const a = rollForItPremise("starlight_academy", "sandbox_with_plot", 4, "Wren Hale");
    const again = rollForItPremise("starlight_academy", "sandbox_with_plot", 4, "Wren Hale");
    const b = rollForItPremise("starlight_academy", "sandbox_with_plot", 5, "Wren Hale");
    expect(again).toEqual(a);
    expect(b.premise).not.toBe(a.premise);
    expect(a.premise.length).toBeGreaterThan(20);
    expect(a.centralConflict.length).toBeGreaterThan(10);
  });
});
