import "server-only";
import { premiseHookTypeSchema, type PremiseHookType } from "@/contracts";

const HOOK_TYPES = premiseHookTypeSchema.options;

/** Deterministic shuffle; picks `count` distinct hook angles for pick-from-three. */
export function pickDistinctPremiseHooks(seed: number, count: number): PremiseHookType[] {
  const shuffled = [...HOOK_TYPES];
  let state = seed >>> 0;
  for (let i = shuffled.length - 1; i > 0; i--) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    const j = state % (i + 1);
    const tmp = shuffled[i]!;
    shuffled[i] = shuffled[j]!;
    shuffled[j] = tmp;
  }
  return shuffled.slice(0, count);
}
