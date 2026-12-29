import "server-only";
import { randomInt } from "node:crypto";

/** Seeds for a newly created world until the player shuffles in the creator. */
export function newWorldSeeds(): { titleSeed: number; bannerSeed: number } {
  const next = () => randomInt(1, 2 ** 31);
  return { titleSeed: next(), bannerSeed: next() };
}
