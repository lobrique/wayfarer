import { worldPresetSchema } from "@/contracts";
import { describe, expect, it } from "vitest";
import { generateWorldTitle } from "./generate";

describe("generateWorldTitle", () => {
  it("is stable for a preset and seed", () => {
    const first = generateWorldTitle("cyberpunk_noir", 918_273);
    const second = generateWorldTitle("cyberpunk_noir", 918_273);
    expect(first).toBe(second);
    expect(first.length).toBeGreaterThan(0);
    expect(first.length).toBeLessThanOrEqual(80);
    expect(first.split(/\s+/).length).toBeLessThanOrEqual(6);
  });

  it("usually changes when the seed changes", () => {
    const a = generateWorldTitle("low_magic_frontier", 1);
    const b = generateWorldTitle("low_magic_frontier", 2);
    expect(a).not.toBe(b);
  });

  it("covers every preset", () => {
    for (const preset of worldPresetSchema.options) {
      expect(generateWorldTitle(preset, 42)).toMatch(/\S/);
    }
  });
});
