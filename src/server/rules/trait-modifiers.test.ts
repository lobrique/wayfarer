import { describe, expect, it } from "vitest";
import type { RollTag } from "@/contracts";
import { traitModifiersForRoll, type TraitForRoll } from "./trait-modifiers";

const trait = (
  name: string,
  type: TraitForRoll["type"],
  rollTags: RollTag[],
  modifier: number,
): TraitForRoll => ({ name, type, rollTags, modifier });

describe("traitModifiersForRoll", () => {
  const roster: TraitForRoll[] = [
    trait("Observant", "strength", ["perception"], 2),
    trait("Silver-Tongued", "strength", ["persuasion"], 2),
    trait("Curious", "strength", ["knowledge", "perception"], 2),
    trait("Plain-Spoken", "flaw", ["persuasion"], -2),
  ];

  it("ignores traits that lack the roll tag", () => {
    const fortune = { points: 0, spent: 0 };
    expect(traitModifiersForRoll(["Silver-Tongued"], "perception", roster, fortune)).toEqual([]);
  });

  it("stacks strengths up to +4", () => {
    const fortune = { points: 0, spent: 0 };
    expect(
      traitModifiersForRoll(
        ["Observant", "Curious", "Silver-Tongued"],
        "perception",
        roster,
        fortune,
      ),
    ).toEqual([
      { source: "trait", label: "Observant", value: 2 },
      { source: "trait", label: "Curious", value: 2 },
    ]);
  });

  it("spends Fortune to skip a flaw penalty", () => {
    const fortune = { points: 1, spent: 0 };
    expect(
      traitModifiersForRoll(["Plain-Spoken", "Silver-Tongued"], "persuasion", roster, fortune),
    ).toEqual([{ source: "trait", label: "Silver-Tongued", value: 2 }]);
    expect(fortune).toEqual({ points: 0, spent: 1 });
  });

  it("applies a flaw when Fortune is empty", () => {
    const fortune = { points: 0, spent: 0 };
    expect(traitModifiersForRoll(["Plain-Spoken"], "persuasion", roster, fortune)).toEqual([
      { source: "trait", label: "Plain-Spoken", value: -2 },
    ]);
  });
});
