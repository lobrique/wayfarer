import { describe, expect, it } from "vitest";
import type { RollResult, StateChange } from "@/contracts";
import {
  filterStateChangesForDisplay,
  formatNpcMetLiveAnnouncement,
  formatRollLine,
  formatStateChange,
  isPlaceholderStateText,
} from "./format";

describe("formatNpcMetLiveAnnouncement", () => {
  it("includes role when present", () => {
    expect(
      formatNpcMetLiveAnnouncement({
        kind: "npc_met",
        name: "Dunstan Orr",
        role: "Toll clerk",
      }),
    ).toBe("You met Dunstan Orr, Toll clerk.");
  });

  it("omits empty role", () => {
    expect(
      formatNpcMetLiveAnnouncement({ kind: "npc_met", name: "Mara Pell", role: "  " }),
    ).toBe("You met Mara Pell.");
  });
});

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
    expect(formatRollLine(roll)).toBe(
      "d20 (14) + Silver-Tongued (+2) = 16 vs DC 16 · Clean Success",
    );
  });
});

describe("isPlaceholderStateText", () => {
  it.each(["none", "N/A", " same ", "NULL"])("matches %s", (text) => {
    expect(isPlaceholderStateText(text)).toBe(true);
  });

  it("keeps real labels", () => {
    expect(isPlaceholderStateText("Trusting")).toBe(false);
    expect(isPlaceholderStateText("Brass Key")).toBe(false);
  });
});

describe("filterStateChangesForDisplay", () => {
  it("drops placeholder names and labels but keeps good changes", () => {
    const input: StateChange[] = [
      { kind: "relationship", name: "Mara Pell", delta: 1, label: "none" },
      { kind: "item_gained", name: "n/a", quantity: 1 },
      { kind: "relationship", name: "Tam Pell", delta: -1, label: null },
      { kind: "status", label: "same" },
      { kind: "location", name: "The Upper Sluice" },
    ];
    expect(filterStateChangesForDisplay(input)).toEqual([
      { kind: "relationship", name: "Tam Pell", delta: -1, label: null },
      { kind: "location", name: "The Upper Sluice" },
    ]);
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
