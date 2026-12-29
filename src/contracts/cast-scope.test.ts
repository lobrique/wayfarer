import { describe, expect, it } from "vitest";
import {
  castScopeInputSchema,
  castScopeNpcRange,
  describeCastScope,
  EMPTY_CAST_SCOPE,
} from "./cast-scope";

describe("castScope", () => {
  it("parses defaults", () => {
    expect(castScopeInputSchema.parse(EMPTY_CAST_SCOPE)).toEqual(EMPTY_CAST_SCOPE);
  });

  it("maps cast size to npc ranges", () => {
    expect(castScopeNpcRange("tight")).toEqual({ min: 2, max: 3 });
    expect(castScopeNpcRange("wide")).toEqual({ min: 5, max: 7 });
  });

  it("formats prompt lines including optional note", () => {
    const text = describeCastScope({
      castSize: "wide",
      pov: "ensemble_threads",
      scope: "campus_and_town",
      note: "a rival dorm across the frozen pond",
    });
    expect(text).toContain("Cast & scope");
    expect(text).toContain("Wide ensemble");
    expect(text).toContain("frozen pond");
  });
});
