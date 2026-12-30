import { describe, expect, it } from "vitest";
import { playMainPortraitHeightClasses } from "./play-shell-layout";

describe("playMainPortraitHeightClasses", () => {
  it("locks the story column to 60dvh when the footer is expanded", () => {
    expect(playMainPortraitHeightClasses(true)).toContain("max-h-[60dvh]");
    expect(playMainPortraitHeightClasses(undefined)).toContain("min-h-[60dvh]");
  });

  it("yields height to the story when the footer is collapsed", () => {
    expect(playMainPortraitHeightClasses(false)).toBe("portrait-play:min-h-0");
    expect(playMainPortraitHeightClasses(false)).not.toContain("60dvh");
  });
});
