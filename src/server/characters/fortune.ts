import "server-only";
import type { CharacterTraitRow } from "@/db/schema";

/** One Fortune point per flaw trait, refreshed when the calendar day changes. */
export function flawFortunePool(traits: readonly Pick<CharacterTraitRow, "type">[]): number {
  return traits.filter((trait) => trait.type === "flaw").length;
}

const dayKey = (date: Date) => date.toISOString().slice(0, 10);

/**
 * Returns the Fortune balance to use this turn. A new UTC day since the last
 * scene starts a fresh pool of one point per flaw.
 */
export function fortuneBalanceForTurn(
  currentPoints: number,
  flawPool: number,
  lastSceneCreatedAt: Date,
  now: Date,
): number {
  if (flawPool === 0) return 0;
  if (dayKey(lastSceneCreatedAt) !== dayKey(now)) return flawPool;
  return currentPoints;
}
