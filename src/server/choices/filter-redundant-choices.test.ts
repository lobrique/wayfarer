import { describe, expect, it } from "vitest";
import {
  filterRedundantChoices,
  textsAreNearDuplicate,
} from "./filter-redundant-choices";

describe("textsAreNearDuplicate", () => {
  it("matches the Akira restatement bug", () => {
    const narration = "You ask Akira what's going on.";
    const choice = "Ask Akira what's going on";
    expect(textsAreNearDuplicate(choice, narration)).toBe(true);
  });

  it("treats you-verb narration and bare imperative as the same", () => {
    expect(textsAreNearDuplicate("You wave at Rae.", "Wave at Rae")).toBe(true);
  });

  it("keeps clearly different next steps", () => {
    expect(textsAreNearDuplicate("Ask Akira what's going on", "Search the back room")).toBe(false);
    expect(
      textsAreNearDuplicate(
        "Press Akira for names",
        "You ask Akira what's going on, but she deflects.",
      ),
    ).toBe(false);
  });
});

describe("filterRedundantChoices", () => {
  const choices = (
    texts: string[],
  ): { text: string; isRisky: boolean; riskReason: string }[] =>
    texts.map((text) => ({ text, isRisky: false, riskReason: "" }));

  it("removes choices that repeat the player action this turn", () => {
    const filtered = filterRedundantChoices(
      choices([
        "Ask Akira what's going on",
        "Listen for footsteps in the hall",
        "Check the windows",
      ]),
      {
        narration:
          "You step into the common room. Akira meets your eyes, tight-lipped.\n\nYou ask Akira what's going on. She hesitates, glancing toward the kitchen.",
        playerAction: "Ask Akira what's going on",
      },
    );
    expect(filtered.map((c) => c.text)).toEqual([
      "Listen for footsteps in the hall",
      "Check the windows",
    ]);
  });

  it("removes choices that repeat the closing narration when there is no player action line", () => {
    const filtered = filterRedundantChoices(
      choices(["Wave at Rae", "Hide behind the hedge", "Call out to the class"]),
      {
        narration: "The courtyard buzzes with noise.\n\nYou wave at Rae. She grins back.",
        playerAction: null,
      },
    );
    expect(filtered.map((c) => c.text)).toEqual(["Hide behind the hedge", "Call out to the class"]);
  });
});