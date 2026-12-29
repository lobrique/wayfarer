import { describe, expect, it } from "vitest";
import { DEFAULT_WORLD_SETTINGS } from "./settings";
import { describeRomancePairingPolicy } from "./romance-pairing";

describe("romance pairing policy", () => {
  it("describes player and NPC rules for defaults", () => {
    const text = describeRomancePairingPolicy(DEFAULT_WORLD_SETTINGS);
    expect(text).toMatch(/man and a woman/);
    expect(text).toMatch(/woman–woman and man–woman/);
    expect(text).toMatch(/never man–man/);
  });
});
