import { describe, expect, it } from "vitest";
import {
  branchWorldInputSchema,
  describeBranchWorld,
  EMPTY_BRANCH_WORLD,
  isAcademyBranchPreset,
} from "./branch-world";

describe("branchWorld", () => {
  it("parses fresh and fork modes", () => {
    expect(branchWorldInputSchema.parse(EMPTY_BRANCH_WORLD)).toEqual(EMPTY_BRANCH_WORLD);
    const fork = branchWorldInputSchema.parse({
      mode: "fork",
      sourceWorldId: "00000000-0000-4000-8000-000000000001",
      whatIf: "new_term",
      note: "mist on the quad",
    });
    expect(fork.mode).toBe("fork");
  });

  it("describes a fork only with an academy source", () => {
    expect(describeBranchWorld(EMPTY_BRANCH_WORLD, null)).toBeNull();
    const text = describeBranchWorld(
      {
        mode: "fork",
        sourceWorldId: "00000000-0000-4000-8000-000000000001",
        whatIf: "scandal_echo",
        note: "",
      },
      {
        title: "Lantern Court",
        preset: "starlight_academy",
        genre: "Academy",
        centralConflict: "A ranked duel threatens a fragile truce.",
        lastTeaser: "The bell tower stayed lit all night.",
        characterName: "Mira",
      },
    );
    expect(text).toContain("Branch world");
    expect(text).toContain("Lantern Court");
    expect(text).toContain("Scandal echo");
    expect(isAcademyBranchPreset("cyberpunk_noir")).toBe(false);
    expect(isAcademyBranchPreset("rose_hall_university")).toBe(true);
  });
});
