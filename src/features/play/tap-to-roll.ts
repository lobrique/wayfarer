import type { RollResult } from "@/contracts";
import { formatRollLine } from "./format";

/** Narration stays hidden until the player reveals a tap-to-roll result. */
export function shouldBufferNarration(
  tapToRoll: boolean,
  roll: RollResult | null,
  rollRevealed: boolean,
): boolean {
  return tapToRoll && roll !== null && !rollRevealed;
}

/** Status line while a turn is streaming. */
export function pendingSceneStatus(
  tapToRoll: boolean,
  roll: RollResult | null,
  rollRevealed: boolean,
  narrativeLength: number,
): string {
  if (shouldBufferNarration(tapToRoll, roll, rollRevealed)) {
    return "Tap to reveal your roll before the story continues.";
  }
  if (narrativeLength > 0) return "…";
  if (roll) return "…";
  return "Checking your action…";
}

/** Footer status while choices are hidden during an in-flight turn. */
export function playTurnFooterStatus(
  pending: { narrative: string; roll: RollResult | null } | null,
  tapToRoll: boolean,
  rollRevealed: boolean,
): string | null {
  if (!pending) return null;
  if (shouldBufferNarration(tapToRoll, pending.roll, rollRevealed)) return null;
  if (pending.narrative.trim().length > 0) return "Drafting your options…";
  return "Figuring out what happens…";
}

/**
 * The roll line shown after the player taps. Extra taps do not re-roll; the same
 * server result is formatted again.
 */
export function rollOutcomeAfterTap(roll: RollResult, tapCount: number): string | null {
  if (tapCount < 1) return null;
  return formatRollLine(roll);
}
