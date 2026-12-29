import { describe, expect, it } from "vitest";
import { emptyStateDiff } from "@/contracts/server";
import type { NpcRow } from "@/db/schema";
import { applyScoreDelta } from "./scores";

/** Mirrors the love-interest affection rule in apply-diff for a cheap unit test. */
function syncAffection(
  row: Pick<NpcRow, "isLoveInterest" | "affectionScore">,
  trustApplied: number,
) {
  return row.isLoveInterest
    ? applyScoreDelta(row.affectionScore, trustApplied)
    : { score: row.affectionScore, applied: 0 };
}

describe("affection sync with trust (v1)", () => {
  it("moves affection when trust changes for a love interest", () => {
    const result = syncAffection({ isLoveInterest: true, affectionScore: 2 }, 1);
    expect(result.score).toBe(3);
  });

  it("leaves affection alone for other NPCs", () => {
    const result = syncAffection({ isLoveInterest: false, affectionScore: 2 }, 2);
    expect(result.score).toBe(2);
    expect(result.applied).toBe(0);
  });

  it("does nothing when the diff updates no NPCs", () => {
    expect(emptyStateDiff().npcsUpdated).toEqual([]);
  });
});
