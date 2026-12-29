import type { WorldPreset } from "@/contracts";
import { mulberry32 } from "@/features/creator/trait-shuffle";
import { TITLE_POOLS } from "./pools";

const MAX_TITLE_LENGTH = 80;
const MAX_WORDS = 6;

const pick = (items: readonly string[], random: () => number) =>
  items[Math.floor(random() * items.length)]!;

const wordCount = (title: string) => title.trim().split(/\s+/).filter(Boolean).length;

/** Seeded title from preset word lists (library §11). */
export function generateWorldTitle(preset: WorldPreset, seed: number): string {
  const pool = TITLE_POOLS[preset];
  const random = mulberry32(seed >>> 0);
  const pattern = pick(pool.patterns, random);
  let title = pattern.replace(/\{(\w+)\}/g, (_, key: string) => {
    const bank = pool.banks[key];
    return bank ? pick(bank, random) : key;
  });
  if (wordCount(title) > MAX_WORDS) {
    title = title.trim().split(/\s+/).slice(0, MAX_WORDS).join(" ");
  }
  return title.slice(0, MAX_TITLE_LENGTH);
}
