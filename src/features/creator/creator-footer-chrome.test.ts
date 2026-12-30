import { describe, expect, it } from "vitest";
import { CREATOR_FOOTER_POSITION } from "./creator-footer-chrome";

describe("creator footer chrome", () => {
  it("uses sticky positioning on portrait play and fixed on wider viewports", () => {
    expect(CREATOR_FOOTER_POSITION).toContain("portrait-play:sticky");
    expect(CREATOR_FOOTER_POSITION).toContain("fixed");
    expect(CREATOR_FOOTER_POSITION).toContain("safe-area-inset-bottom");
  });
});
