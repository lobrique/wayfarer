import { SCORE_MAX, SCORE_MIN } from "@/contracts";

/** "+3", "0" or "−2", with a real minus sign. */
export function formatScore(score: number): string {
  if (score === 0) return "0";
  return `${score > 0 ? "+" : "\u2212"}${Math.abs(score)}`;
}

/** The filled part of a meter whose zero is in the middle, in percent of its width. */
export function scoreFill(score: number): { left: number; width: number } {
  const range = SCORE_MAX - SCORE_MIN;
  const clamped = Math.min(SCORE_MAX, Math.max(SCORE_MIN, score));
  return {
    left: ((Math.min(clamped, 0) - SCORE_MIN) / range) * 100,
    width: (Math.abs(clamped) / range) * 100,
  };
}
