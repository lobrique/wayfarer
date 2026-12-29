import { describe, expect, it } from "vitest";
import { describeInspiredBy, inspiredByInputSchema } from "./inspired-by";

describe("inspiredBy", () => {
  it("caps trope picks at three", () => {
    const parsed = inspiredByInputSchema.safeParse({
      tropes: ["rivals_to_lovers", "fake_couple", "slow_pining", "class_divide"],
      note: "",
    });
    expect(parsed.success).toBe(false);
  });

  it("formats prompt lines when tropes or a note are set", () => {
    const text = describeInspiredBy({
      tropes: ["fake_couple", "forced_proximity"],
      note: "mist on the quad at dawn",
    });
    expect(text).toContain("Inspired-by tones");
    expect(text).toContain("Fake couple");
    expect(text).toContain("mist on the quad");
  });

  it("returns null when empty", () => {
    expect(describeInspiredBy({ tropes: [], note: "" })).toBeNull();
    expect(describeInspiredBy(undefined)).toBeNull();
  });
});
