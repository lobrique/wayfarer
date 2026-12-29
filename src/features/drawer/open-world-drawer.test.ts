import { describe, expect, it } from "vitest";
import { normalizeDrawerSection, parseOpenWorldDrawerDetail } from "./open-world-drawer";

describe("normalizeDrawerSection", () => {
  it.each([
    ["you", "you"],
    ["people", "people"],
    ["character", "you"],
    ["inventory", "you"],
    ["reputation", "you"],
    ["settings", "settings"],
    ["story", "story"],
  ] as const)("maps %s to %s", (input, expected) => {
    expect(normalizeDrawerSection(input)).toBe(expected);
  });

  it("returns undefined for unknown sections", () => {
    expect(normalizeDrawerSection("quests")).toBeUndefined();
    expect(normalizeDrawerSection(undefined)).toBeUndefined();
  });
});

describe("parseOpenWorldDrawerDetail", () => {
  it("reads a legacy section string", () => {
    expect(parseOpenWorldDrawerDetail("people")).toEqual({ section: "people" });
    expect(parseOpenWorldDrawerDetail("inventory")).toEqual({ section: "you" });
  });

  it("reads section and highlight from an object", () => {
    expect(parseOpenWorldDrawerDetail({ section: "inventory", highlight: "Brass Key" })).toEqual({
      section: "you",
      highlight: "Brass Key",
    });
  });

  it("treats undefined as an empty request", () => {
    expect(parseOpenWorldDrawerDetail(undefined)).toEqual({});
  });
});
