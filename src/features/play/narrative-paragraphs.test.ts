import { describe, expect, it } from "vitest";
import { collapseNarrativeParagraphBreaks } from "./narrative-paragraphs";

describe("collapseNarrativeParagraphBreaks", () => {
  it("collapses multiple newlines to one", () => {
    expect(collapseNarrativeParagraphBreaks("A\n\n\nB")).toBe("A\nB");
  });

  it("leaves single newlines alone", () => {
    expect(collapseNarrativeParagraphBreaks("A\nB")).toBe("A\nB");
  });
});
