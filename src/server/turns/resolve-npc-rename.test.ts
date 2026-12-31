import { describe, expect, it } from "vitest";
import { isRejectedNpcRenameName, resolveNpcRenameName } from "./resolve-npc-rename";

describe("isRejectedNpcRenameName", () => {
  it.each(["same", " SAME ", "Stranger", "none", ""])("rejects %j", (name) => {
    expect(isRejectedNpcRenameName(name)).toBe(true);
  });

  it("allows a real reveal name", () => {
    expect(isRejectedNpcRenameName("Tam Pell")).toBe(false);
  });
});

describe("resolveNpcRenameName", () => {
  const world = [
    { id: "a", name: "Mara Pell" },
    { id: "b", name: "Dunstan Orr" },
  ];

  it("keeps the current name when newName would collide", () => {
    expect(resolveNpcRenameName("Dunstan Orr", "Mara Pell", world, "b")).toEqual({
      appliedName: "Dunstan Orr",
      storedNewName: null,
    });
  });

  it("keeps the current name for garbage newName and still allows other fields upstream", () => {
    expect(resolveNpcRenameName("Dunstan Orr", "same", world, "b")).toEqual({
      appliedName: "Dunstan Orr",
      storedNewName: null,
    });
  });

  it("applies a valid rename", () => {
    expect(resolveNpcRenameName("The hooded stranger", "Tam Pell", world, "c")).toEqual({
      appliedName: "Tam Pell",
      storedNewName: "Tam Pell",
    });
  });
});
