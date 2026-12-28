import { describe, expect, it } from "vitest";
import type { RollResult, StateChange } from "@/contracts";
import { formatRollLine, formatStateChange } from "./format";

describe("formatRollLine", () => {
  it("lists modifiers and the outcome tier", () => {
    const roll: RollResult = {
      attempt: "Talk the clerk round",
      d20: 14,
      modifiers: [{ source: "trait", label: "Silver-Tongued", value: 2 }],
      total: 16,
      dc: 16,
      tier: "clean_success",
    };
    expect(formatRollLine(roll)).toBe("d20: 14 +2 (Silver-Tongued) = 16 vs DC 16 · Clean Success");
  });
});

describe("formatStateChange", () => {
  it.each<[StateChange, string]>([
    [
      { kind: "relationship", name: "Mara Pell", delta: 1, label: "Trusting" },
      "+1 Trusting: Mara Pell",
    ],
    [{ kind: "item_gained", name: "Brass Key", quantity: 1 }, "Gained: Brass Key"],
    [{ kind: "reputation", name: "Docks", delta: 1, label: "Tolerated" }, "Docks +1 (Tolerated)"],
    [{ kind: "location", name: "The Upper Sluice" }, "The Upper Sluice"],
  ])("formats %o", (change, label) => {
    expect(formatStateChange(change)).toBe(label);
  });
});
