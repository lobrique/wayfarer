import { describe, expect, it } from "vitest";
import { openingRomanceCastHint } from "./opening-romance-hint";

describe("openingRomanceCastHint", () => {
  it("stays silent for single love interest", () => {
    expect(openingRomanceCastHint("single", 1)).toBeNull();
  });

  it("describes triangle and harem without personal detail", () => {
    expect(openingRomanceCastHint("triangle", 0)?.detail).toBe(
      "Two romance threads are possible.",
    );
    expect(openingRomanceCastHint("harem", 0)?.detail).toBe(
      "Several romance threads are possible.",
    );
  });

  it("adds a count when at least two interests are known", () => {
    expect(openingRomanceCastHint("triangle", 2)?.detail).toBe(
      "Two romance threads are possible (2 recurring interests in your cast).",
    );
  });
});