import "server-only";
import { SCORE_MAX, SCORE_MIN } from "@/contracts";

/** Clamps to the allowed range and returns how much actually changed. */
export function applyScoreDelta(score: number, delta: number): { score: number; applied: number } {
  const next = Math.min(SCORE_MAX, Math.max(SCORE_MIN, score + delta));
  return { score: next, applied: next - score };
}
