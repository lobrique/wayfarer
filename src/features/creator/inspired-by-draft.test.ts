import { describe, expect, it } from "vitest";
import { newRomanceGuidedDraft } from "./draft";
import { toggleInspiredByTrope } from "./inspired-by-draft";
import { MAX_INSPIRED_BY_TROPES } from "./inspired-by-options";

describe("toggleInspiredByTrope", () => {
  it("toggles tropes and enforces the max", () => {
    let draft = newRomanceGuidedDraft();
    draft = toggleInspiredByTrope(draft, "rivals_to_lovers");
    draft = toggleInspiredByTrope(draft, "fake_couple");
    draft = toggleInspiredByTrope(draft, "slow_pining");
    expect(draft.inspiredBy.tropes).toHaveLength(MAX_INSPIRED_BY_TROPES);
    const ignored = toggleInspiredByTrope(draft, "class_divide");
    expect(ignored.inspiredBy.tropes).toHaveLength(MAX_INSPIRED_BY_TROPES);
    const cleared = toggleInspiredByTrope(draft, "fake_couple");
    expect(cleared.inspiredBy.tropes).toEqual(["rivals_to_lovers", "slow_pining"]);
  });
});
