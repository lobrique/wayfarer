import type { TraitType } from "@/contracts/traits";
import type { PoolTrait } from "./trait-pools";

/** Small deterministic PRNG for trait offers (mulberry32). */
export function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const shuffleCopy = <T>(items: readonly T[], random: () => number): T[] => {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j]!, copy[i]!];
  }
  return copy;
};

const keyOf = (trait: PoolTrait) => trait.id;

/** Picks a fresh offer window without dropping traits the player already chose. */
export function shuffleTraitOffer(
  strengths: readonly PoolTrait[],
  flaws: readonly PoolTrait[],
  seed: number,
  selected: readonly PoolTrait[],
  counts: { strength: number; flaw: number },
): { strengths: PoolTrait[]; flaws: PoolTrait[] } {
  const chosen = new Set(selected.map(keyOf));
  const pick = (pool: readonly PoolTrait[], type: TraitType, count: number, salt: number) => {
    const available = shuffleCopy(
      pool.filter((trait) => !chosen.has(keyOf(trait))),
      mulberry32(seed + salt),
    );
    const offer = available.slice(0, count);
    for (const trait of selected.filter((t) => t.type === type)) {
      if (!offer.some((entry) => keyOf(entry) === keyOf(trait))) offer.push(trait);
    }
    return offer;
  };

  return {
    strengths: pick(strengths, "strength", counts.strength, 11),
    flaws: pick(flaws, "flaw", counts.flaw, 29),
  };
}
