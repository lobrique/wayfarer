import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { saveJson } from "./save-json";
import { formatScore, scoreFill } from "./score";
import { followSaved, isDirty, keepEdit, readKeptEdit } from "./story-edit";

afterEach(() => vi.unstubAllGlobals());

describe("score meter", () => {
  it.each([
    [-10, "\u221210", { left: 0, width: 50 }],
    [-2, "\u22122", { left: 40, width: 10 }],
    [0, "0", { left: 50, width: 0 }],
    [3, "+3", { left: 50, width: 15 }],
    [10, "+10", { left: 50, width: 50 }],
  ])("draws %i outwards from the middle", (score, text, fill) => {
    expect(formatScore(score)).toBe(text);
    expect(scoreFill(score)).toEqual(fill);
  });
});

describe("story edit", () => {
  it("does not count spaces at the ends as a change", () => {
    expect(isDirty({ text: "You kept the key.\n", base: "You kept the key." })).toBe(false);
    expect(isDirty({ text: "You lost the key.", base: "You kept the key." })).toBe(true);
    expect(isDirty(null)).toBe(false);
  });

  it("moves to the newer version when the player has typed nothing", () => {
    expect(followSaved({ text: "Old.", base: "Old." }, "New.")).toEqual({
      text: "New.",
      base: "New.",
    });
  });

  it("keeps the player's text and its old base when both sides changed", () => {
    const edit = { text: "Mine.", base: "Old." };
    expect(followSaved(edit, "New.")).toBe(edit);
  });

  it("has no conflict when the newer version is the player's own text", () => {
    expect(followSaved({ text: "Mine. ", base: "Old." }, "Mine.")).toEqual({
      text: "Mine.",
      base: "Mine.",
    });
  });
});

describe("edits kept on the device", () => {
  let items: Map<string, string>;
  beforeEach(() => {
    items = new Map();
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => items.get(key) ?? null,
      setItem: (key: string, value: string) => items.set(key, value),
      removeItem: (key: string) => items.delete(key),
    });
  });

  it("come back for the same world only, and go once nothing is unsaved", () => {
    const edit = { text: "Mine.", base: "Old." };
    keepEdit("a", edit);
    expect(readKeptEdit("a")).toEqual(edit);
    expect(readKeptEdit("b")).toBeNull();
    keepEdit("a", { text: "Old.", base: "Old." });
    expect(items.size).toBe(0);
  });

  it.each(["not json", "{}", '{"text":1,"base":"Old."}'])("ignores %s", (value) => {
    keepEdit("a", { text: "Mine.", base: "Old." });
    items.set([...items.keys()][0]!, value);
    expect(readKeptEdit("a")).toBeNull();
  });

  it("are skipped when storage is turned off", () => {
    vi.stubGlobal("localStorage", undefined);
    expect(() => keepEdit("a", { text: "Mine.", base: "Old." })).not.toThrow();
    expect(readKeptEdit("a")).toBeNull();
  });
});

describe("saveJson", () => {
  const answer = (fetch: () => Promise<Response>) => vi.stubGlobal("fetch", fetch);

  it("passes on the server's code and message", async () => {
    const error = { code: "edit_conflict", message: "It changed.", retryable: false };
    answer(async () => Response.json({ error }, { status: 409 }));
    await expect(saveJson("/x", "PUT", {})).rejects.toMatchObject({
      code: "edit_conflict",
      message: "It changed.",
    });
  });

  it("explains a lost connection and an answer that is not JSON", async () => {
    answer(async () => Promise.reject(new TypeError("Failed to fetch")));
    await expect(saveJson("/x", "PUT", {})).rejects.toMatchObject({
      code: null,
      message: expect.stringContaining("connection"),
    });
    answer(async () => new Response("<html>", { status: 502 }));
    await expect(saveJson("/x", "PUT", {})).rejects.toMatchObject({ code: "internal" });
  });
});
