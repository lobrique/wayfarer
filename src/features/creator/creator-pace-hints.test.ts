import { describe, expect, it } from "vitest";
import { LOVE_INTEREST_MODES, READING_LEVELS, TURN_LENGTHS } from "./options";

describe("creator pace hints", () => {
  it("labels reading level and turn length with honest load notes", () => {
    expect(READING_LEVELS.find((o) => o.value === "literary")?.paceNote).toMatch(/slower/i);
    expect(TURN_LENGTHS.find((o) => o.value === "novel")?.paceNote).toMatch(/slower/i);
    expect(TURN_LENGTHS.find((o) => o.value === "snappy")?.paceNote).toMatch(/faster/i);
  });

  it("warns when more love interests mean heavier world generation", () => {
    expect(LOVE_INTEREST_MODES.find((o) => o.value === "single")?.paceNote).toMatch(/simpler/i);
    expect(LOVE_INTEREST_MODES.find((o) => o.value === "harem")?.paceNote).toMatch(/more/i);
  });
});
