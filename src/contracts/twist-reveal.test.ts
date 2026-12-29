import { describe, expect, it } from "vitest";
import { describeTwistReveal } from "./twist-reveal";
import { DEFAULT_WORLD_SETTINGS } from "./settings";

describe("twist reveal", () => {
  it("describes sealed defaults", () => {
    const text = describeTwistReveal(DEFAULT_WORLD_SETTINGS);
    expect(text).toMatch(/Seal the hidden beat/);
    expect(text).toMatch(/discoveries, choices/);
  });

  it("drops earn timing when secrets are off", () => {
    const text = describeTwistReveal({
      ...DEFAULT_WORLD_SETTINGS,
      twistRevealMode: "plain_sight",
    });
    expect(text).toMatch(/hiddenPlot to null/);
    expect(text).not.toMatch(/relationship milestones/);
  });

  it("includes shape hint without echoing in visible copy", () => {
    const text = describeTwistReveal({
      ...DEFAULT_WORLD_SETTINGS,
      twistRevealMode: "shape_hint",
      twistRevealNote: "  a swapped identity at the winter formal  ",
    });
    expect(text).toContain("winter formal");
    expect(text).toMatch(/do not quote in visible copy/);
  });
});
