import { describe, expect, it } from "vitest";
import { parseOpenWorldDrawerDetail } from "./open-world-drawer";

describe("parseOpenWorldDrawerDetail", () => {
  it("reads a legacy section string", () => {
    expect(parseOpenWorldDrawerDetail("people")).toEqual({ section: "people" });
  });

  it("reads section and highlight from an object", () => {
    expect(parseOpenWorldDrawerDetail({ section: "inventory", highlight: "Brass Key" })).toEqual({
      section: "inventory",
      highlight: "Brass Key",
    });
  });

  it("treats undefined as an empty request", () => {
    expect(parseOpenWorldDrawerDetail(undefined)).toEqual({});
  });
});
