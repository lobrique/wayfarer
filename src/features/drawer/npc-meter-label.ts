/** Short labels for affection and jealousy meters (trust uses the GM's relationshipLabel). */
export function meterAxisLabel(score: number, axis: "affection" | "jealousy"): string {
  if (axis === "affection") {
    if (score <= -5) return "Cold";
    if (score < 0) return "Distant";
    if (score === 0) return "Neutral";
    if (score <= 5) return "Warm";
    return "Devoted";
  }
  if (score <= -5) return "At ease";
  if (score < 0) return "Calm";
  if (score === 0) return "Calm";
  if (score <= 5) return "Watchful";
  return "Burning";
}
