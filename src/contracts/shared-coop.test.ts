import { describe, expect, it } from "vitest";
import { describeSharedCoop, EMPTY_SHARED_COOP, sharedCoopInputSchema } from "./shared-coop";

describe("sharedCoop", () => {
  it("parses the empty default", () => {
    expect(sharedCoopInputSchema.parse(EMPTY_SHARED_COOP)).toEqual(EMPTY_SHARED_COOP);
  });

  it("describes pass-and-play with co-player details", () => {
    const text = describeSharedCoop({
      mode: "pass_and_play",
      coPlayerName: "Rowan",
      coPlayerNote: "quiet rival in the east wing",
      handoffNote: "hand over after choices appear",
    });
    expect(text).toContain("Pass-and-play");
    expect(text).toContain("Rowan");
    expect(text).toContain("east wing");
    expect(text).toContain("hand over after choices");
  });

  it("returns null for solo", () => {
    expect(describeSharedCoop(EMPTY_SHARED_COOP)).toBeNull();
    expect(describeSharedCoop(undefined)).toBeNull();
  });
});
