import { describe, expect, it } from "vitest";
import { teaserFromFirstSentence } from "@/lib/teaser-from-narrative";

describe("teaserFromFirstSentence", () => {
  it("keeps the first sentence", () => {
    expect(
      teaserFromFirstSentence("You reach the inn. Rain hammers the roof. The door sticks."),
    ).toBe("You reach the inn.");
  });

  it("collapses newlines", () => {
    expect(teaserFromFirstSentence("You wait.\n\nFootsteps approach.")).toBe("You wait.");
  });

  it("truncates when there is no sentence end", () => {
    const long = "a".repeat(200);
    expect(teaserFromFirstSentence(long).length).toBeLessThanOrEqual(160);
    expect(teaserFromFirstSentence(long).endsWith("…")).toBe(true);
  });
});
