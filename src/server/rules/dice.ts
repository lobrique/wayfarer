import "server-only";
import { randomInt } from "node:crypto";
import type { DifficultyClass, OutcomeTier } from "@/contracts";

/** Returns a whole number from 1 to 20. */
export type RollDie = () => number;

/** `randomInt` excludes its upper bound and has no modulo bias. */
export const rollD20: RollDie = () => randomInt(1, 21);

/** A total this far below the DC, or closer, still succeeds at a cost. */
const MIXED_SUCCESS_MARGIN = 3;

/** The die's own face decides a natural 1 or 20, whatever the modifiers and DC. */
export function outcomeTier(d20: number, total: number, dc: DifficultyClass): OutcomeTier {
  if (d20 === 1) return "critical_failure";
  if (d20 === 20) return "critical_success";
  if (total >= dc) return "clean_success";
  if (total >= dc - MIXED_SUCCESS_MARGIN) return "mixed_success";
  return "clean_failure";
}
