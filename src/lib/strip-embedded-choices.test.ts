import { describe, expect, it } from "vitest";
import { stripEmbeddedChoiceList } from "./strip-embedded-choices";

describe("stripEmbeddedChoiceList", () => {
  it("removes trailing A–D bullet choices and optional header", () => {
    const raw = `You stand in the courtyard. Rain smells sweet.

What do you do?
- A) Approach the girl by the fountain.
- B) Turn away.
- C) Find Ms. Katsuragi.
- D) Duck into the staff room.`;

    expect(stripEmbeddedChoiceList(raw)).toBe(
      "You stand in the courtyard. Rain smells sweet.",
    );
  });

  it("removes parenthesis letter forms on separate lines", () => {
    const raw = `The bell rings.

(A) Stay.
(B) Run.`;
    expect(stripEmbeddedChoiceList(raw)).toBe("The bell rings.");
  });

  it("leaves prose without a choice block unchanged", () => {
    const raw = "You pause at the gate.\n\nA distant shout carries.";
    expect(stripEmbeddedChoiceList(raw)).toBe(raw);
  });

  it("does not strip a single trailing option line", () => {
    const raw = "You wait.\n\nA) Only one option — odd model slip.";
    expect(stripEmbeddedChoiceList(raw)).toBe(raw);
  });
});