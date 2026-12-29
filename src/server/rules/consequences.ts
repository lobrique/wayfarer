import "server-only";
import type { Consequences, OutcomeTier, RollResult } from "@/contracts";
import type { Choice } from "@/contracts/scene";
import type { TurnAction } from "@/contracts/turn";

/** Server-owned copy shown when Hardcore death gates pass. */
export const HARDCORE_DEATH_REASON = "The attempt went wrong, and your character did not survive.";

export function rollFailed(tier: OutcomeTier): boolean {
  return tier === "critical_failure" || tier === "clean_failure";
}

/** True when the prior scene offered at least one risky choice (Hardcore death warning). */
export function hardcoreDeathWarningIssued(choices: readonly Choice[]): boolean {
  return choices.some((choice) => choice.isRisky);
}

export function actionIsRisky(action: TurnAction, choices: readonly Choice[]): boolean {
  if (action.kind !== "choice") return false;
  return choices.find((choice) => choice.id === action.choiceId)?.isRisky ?? false;
}

export function hardcoreDeathFromRoll(input: {
  consequences: Consequences;
  deathWarningIssued: boolean;
  actionRisky: boolean;
  roll: RollResult | null;
}): { reason: string } | null {
  if (input.consequences !== "hardcore") return null;
  if (!input.deathWarningIssued || !input.actionRisky || !input.roll) return null;
  if (!rollFailed(input.roll.tier)) return null;
  return { reason: HARDCORE_DEATH_REASON };
}

/**
 * Merges model-proposed endings with server Hardcore death rules. Placeholder
 * endings are handled later in `normalizeStateDiffEnding`.
 */
export function reconcileTurnEnding(
  consequences: Consequences,
  modelEnding: { reason: string } | null | undefined,
  forcedDeath: { reason: string } | null,
): { reason: string } | null {
  if (forcedDeath) return forcedDeath;
  if (consequences === "hardcore" && modelEnding) return null;
  if (consequences === "forgiving" && modelEnding) return null;
  return modelEnding ?? null;
}

export function canUndoTurn(
  consequences: Consequences,
  turnCount: number,
  undoUsedThisTurn: boolean,
): boolean {
  if (turnCount < 1) return false;
  if (consequences === "hardcore") return false;
  if (consequences === "realistic" && undoUsedThisTurn) return false;
  return true;
}

export function undoBlockedMessage(consequences: Consequences, undoUsedThisTurn: boolean): string {
  if (consequences === "hardcore") {
    return "Hardcore worlds cannot rewind saved turns.";
  }
  if (consequences === "realistic" && undoUsedThisTurn) {
    return "You already used your one rewind for this turn.";
  }
  return "That turn cannot be undone.";
}
