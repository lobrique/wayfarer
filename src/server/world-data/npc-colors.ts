import "server-only";
import type { LoveInterestMode } from "@/contracts";
import { NPC_COLOR_COUNT } from "@/contracts/npc-colors";
import type { KnownFact } from "@/contracts/server";

export interface NpcColorCandidate {
  isLoveInterest: boolean;
}

const LOVE_INTEREST_ROLE = /\b(love interest|romantic interest|paramour|beloved|courted|suitor)\b/i;

export function mainLoveInterestSlots(mode: LoveInterestMode): number {
  switch (mode) {
    case "single":
      return 1;
    case "triangle":
      return 2;
    case "harem":
      return 3;
  }
}

/** Guess love-interest status when the model omits the flag. */
export function inferLoveInterest(role: string, explicit?: boolean): boolean {
  if (explicit === true) return true;
  if (explicit === false) return false;
  return LOVE_INTEREST_ROLE.test(role);
}

export function defaultWhoSummary(role: string, knownFacts: readonly KnownFact[]): string {
  const publicFact = knownFacts.find((fact) => !fact.isSecret)?.text;
  if (publicFact) return `${role}. ${publicFact}`;
  return role;
}

/**
 * Assigns the next stable color index for one NPC. Love interests each get a
 * distinct index; extras share indices only after the palette is exhausted.
 */
export function assignColorIndex(
  existing: readonly { colorIndex: number; isLoveInterest: boolean }[],
  isLoveInterest: boolean,
  loveInterestMode: LoveInterestMode,
): number {
  const used = new Set(existing.map((row) => row.colorIndex));
  const mainSlots = mainLoveInterestSlots(loveInterestMode);

  if (isLoveInterest) {
    for (let index = 0; index < mainSlots; index++) {
      const takenByMain = existing.some((row) => row.isLoveInterest && row.colorIndex === index);
      if (!takenByMain) return index;
    }
  }

  for (let index = 0; index < NPC_COLOR_COUNT; index++) {
    if (!used.has(index)) return index;
  }
  return 0;
}
