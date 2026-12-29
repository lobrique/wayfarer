import { z } from "zod";

/** Fiction trope shapes for guided romance — no real titles or people. */
export const inspiredByTropeSchema = z.enum([
  "rivals_to_lovers",
  "fake_couple",
  "forbidden_romance",
  "slow_pining",
  "grumpy_meets_soft",
  "class_divide",
  "forced_proximity",
  "competition_spark",
  "quiet_bond",
  "second_chance",
]);
export type InspiredByTrope = z.infer<typeof inspiredByTropeSchema>;

export const inspiredByInputSchema = z.object({
  tropes: z.array(inspiredByTropeSchema).max(3),
  /** Optional vibe note; must stay invented (no real franchises). */
  note: z.string().trim().max(200),
});
export type InspiredByInput = z.infer<typeof inspiredByInputSchema>;

export const EMPTY_INSPIRED_BY: InspiredByInput = { tropes: [], note: "" };

const TROPE_LINES: Record<InspiredByTrope, string> = {
  rivals_to_lovers:
    "Rivals to lovers: sharp banter, competing goals, respect earned through friction.",
  fake_couple: "Fake couple: a public pretense that complicates real feelings.",
  forbidden_romance:
    "Forbidden romance: attraction across a line the world takes seriously (rank, oath, rivalry).",
  slow_pining: "Slow-burn pining: longing held back by timing, pride, or circumstance.",
  grumpy_meets_soft: "Grumpy meets sunshine: contrast in temperament, warmth worn in slowly.",
  class_divide: "Class divide: different stations or circles colliding with mutual curiosity.",
  forced_proximity:
    "Forced proximity: shared quarters, shifts, or assignments that refuse distance.",
  competition_spark: "Competition spark: chemistry through contests, ranks, and measured respect.",
  quiet_bond: "Quiet bond: a tie kept private while the campus watches something else.",
  second_chance: "Second chance: history between two people who meet again under new rules.",
};

/** Prompt text for world/premise generation; omit when nothing is selected. */
export function describeInspiredBy(input: InspiredByInput | undefined): string | null {
  if (!input) return null;
  const lines: string[] = [];
  for (const trope of input.tropes) {
    lines.push(`- ${TROPE_LINES[trope]}`);
  }
  const note = input.note.trim();
  if (note) {
    lines.push(`- Player vibe note (fiction only, do not name real works): ${note}`);
  }
  if (lines.length === 0) return null;
  return [
    "Inspired-by tones (borrow mood, not plots or names from any real story):",
    ...lines,
  ].join("\n");
}
