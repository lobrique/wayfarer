import type { RollModifier, RollTag } from "@/contracts";

export const TRAIT_MODIFIER_CAP = 4;

export interface TraitForRoll {
  name: string;
  type: "strength" | "flaw";
  rollTags: readonly string[];
  modifier: number;
}

export interface FortuneLedger {
  points: number;
  /** How many points were spent this roll (for persistence). */
  spent: number;
}

/**
 * Applies cited traits that match the roll tag, spending Fortune to cancel flaw
 * penalties when points are available. Stacks to ±TRAIT_MODIFIER_CAP by dropping
 * modifiers cited last once the cap is reached.
 */
export function traitModifiersForRoll(
  citedNames: readonly string[],
  rollTag: RollTag,
  traits: readonly TraitForRoll[],
  fortune: FortuneLedger,
): RollModifier[] {
  const byName = new Map(traits.map((trait) => [trait.name.trim().toLowerCase(), trait]));
  const modifiers: RollModifier[] = [];
  let runningTotal = 0;

  for (const raw of citedNames) {
    const trait = byName.get(raw.trim().toLowerCase());
    if (!trait || !trait.rollTags.includes(rollTag)) continue;

    let value = trait.modifier;
    if (trait.type === "flaw" && value < 0 && fortune.points > 0) {
      fortune.points -= 1;
      fortune.spent += 1;
      continue;
    }

    const next = runningTotal + value;
    if (next > TRAIT_MODIFIER_CAP) {
      if (runningTotal >= TRAIT_MODIFIER_CAP) continue;
      value = TRAIT_MODIFIER_CAP - runningTotal;
    } else if (next < -TRAIT_MODIFIER_CAP) {
      if (runningTotal <= -TRAIT_MODIFIER_CAP) continue;
      value = -TRAIT_MODIFIER_CAP - runningTotal;
    }

    if (value === 0) continue;
    runningTotal += value;
    modifiers.push({
      source: "trait",
      label: trait.name,
      value: value as -2 | -1 | 1 | 2,
    });
  }

  return modifiers;
}
