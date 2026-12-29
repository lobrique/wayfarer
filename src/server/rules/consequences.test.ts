import { describe, expect, it } from "vitest";
import type { RollResult } from "@/contracts";
import {
  actionIsRisky,
  canUndoTurn,
  hardcoreDeathFromRoll,
  hardcoreDeathWarningIssued,
  HARDCORE_DEATH_REASON,
  reconcileTurnEnding,
  rollFailed,
} from "./consequences";

const failRoll: RollResult = {
  attempt: "Leap the gap",
  d20: 3,
  modifiers: [],
  total: 3,
  dc: 13,
  tier: "clean_failure",
};

describe("hardcore death pipeline", () => {
  const warned = [{ id: "1", text: "Jump.", isRisky: true }];
  const safe = [{ id: "1", text: "Wait.", isRisky: false }];

  it("requires a prior-turn warning, a risky pick, and a failed roll", () => {
    expect(
      hardcoreDeathFromRoll({
        consequences: "hardcore",
        deathWarningIssued: true,
        actionRisky: true,
        roll: failRoll,
      }),
    ).toEqual({ reason: HARDCORE_DEATH_REASON });

    expect(
      hardcoreDeathFromRoll({
        consequences: "hardcore",
        deathWarningIssued: false,
        actionRisky: true,
        roll: failRoll,
      }),
    ).toBeNull();

    expect(
      hardcoreDeathFromRoll({
        consequences: "hardcore",
        deathWarningIssued: true,
        actionRisky: false,
        roll: failRoll,
      }),
    ).toBeNull();

    expect(
      hardcoreDeathFromRoll({
        consequences: "hardcore",
        deathWarningIssued: true,
        actionRisky: true,
        roll: null,
      }),
    ).toBeNull();

    expect(
      hardcoreDeathFromRoll({
        consequences: "hardcore",
        deathWarningIssued: true,
        actionRisky: true,
        roll: { ...failRoll, tier: "mixed_success" },
      }),
    ).toBeNull();
  });

  it("does not apply outside Hardcore", () => {
    expect(
      hardcoreDeathFromRoll({
        consequences: "realistic",
        deathWarningIssued: true,
        actionRisky: true,
        roll: failRoll,
      }),
    ).toBeNull();
  });

  it("treats risky choices on the prior scene as the warning", () => {
    expect(hardcoreDeathWarningIssued(warned)).toBe(true);
    expect(hardcoreDeathWarningIssued(safe)).toBe(false);
  });

  it("reads risk from the committed choice action", () => {
    expect(actionIsRisky({ kind: "choice", choiceId: "1" }, warned)).toBe(true);
    expect(actionIsRisky({ kind: "freeform", text: "Jump." }, warned)).toBe(false);
  });

  it("lets the server own death while stripping model endings in Hardcore", () => {
    expect(reconcileTurnEnding("hardcore", { reason: "Model death." }, null)).toBeNull();
    expect(
      reconcileTurnEnding(
        "hardcore",
        { reason: "Model death." },
        {
          reason: HARDCORE_DEATH_REASON,
        },
      ),
    ).toEqual({ reason: HARDCORE_DEATH_REASON });
  });

  it("blocks forgiving deaths from the model", () => {
    expect(reconcileTurnEnding("forgiving", { reason: "You died." }, null)).toBeNull();
  });
});

describe("undo limits", () => {
  it("matches forgiving, realistic, and hardcore rules", () => {
    expect(canUndoTurn("forgiving", 3, false)).toBe(true);
    expect(canUndoTurn("forgiving", 3, true)).toBe(true);

    expect(canUndoTurn("realistic", 3, false)).toBe(true);
    expect(canUndoTurn("realistic", 3, true)).toBe(false);

    expect(canUndoTurn("hardcore", 3, false)).toBe(false);
    expect(canUndoTurn("hardcore", 0, false)).toBe(false);
  });
});

describe("rollFailed", () => {
  it("counts clean and critical failures only", () => {
    expect(rollFailed("clean_failure")).toBe(true);
    expect(rollFailed("critical_failure")).toBe(true);
    expect(rollFailed("mixed_success")).toBe(false);
    expect(rollFailed("clean_success")).toBe(false);
  });
});
