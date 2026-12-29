import { describe, expect, it } from "vitest";
import { DEFAULT_WORLD_SETTINGS } from "@/contracts";
import { describeRomanceSettings, describeSettings, gameMasterPrompt } from "./game-master";

describe("game master prompts", () => {
  it("includes romance pairing policy in settings and GM orders", () => {
    const settingsText = describeSettings(DEFAULT_WORLD_SETTINGS);
    expect(settingsText).toMatch(/Romance pairing policy/);
    expect(settingsText).toMatch(/man and a woman/);

    const romance = describeRomanceSettings(DEFAULT_WORLD_SETTINGS);
    expect(romance).toMatch(/never man–man/);

    const gm = gameMasterPrompt(DEFAULT_WORLD_SETTINGS);
    expect(gm).toMatch(/romance pairing policy/);
    expect(gm).toMatch(/background couples/);
  });
});
