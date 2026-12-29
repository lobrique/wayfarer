import "server-only";
import type { CharacterTraitEntry } from "@/contracts";
import type { Db } from "@/db/client";
import { characterTraits, type CharacterTraitRow } from "@/db/schema";
import type { TraitForRoll } from "@/server/rules/trait-modifiers";

export function traitRowsFromEntries(characterId: string, traits: readonly CharacterTraitEntry[]) {
  return traits.map((trait) => ({
    characterId,
    traitId: trait.traitId,
    name: trait.name,
    type: trait.type,
    rollTags: [...trait.rollTags],
    modifier: trait.modifier,
    npcReaction: trait.npcReaction,
    downside: trait.downside,
    isCustom: trait.isCustom,
  }));
}

export async function insertCharacterTraits(
  tx: Db,
  characterId: string,
  traits: readonly CharacterTraitEntry[],
): Promise<void> {
  if (traits.length === 0) return;
  await tx.insert(characterTraits).values(traitRowsFromEntries(characterId, traits));
}

export function traitNamesFromRows(rows: readonly { name: string }[]): string[] {
  return rows.map((row) => row.name);
}

export function traitsForRolls(rows: readonly CharacterTraitRow[]): TraitForRoll[] {
  return rows.map((row) => ({
    name: row.name,
    type: row.type,
    rollTags: row.rollTags,
    modifier: row.modifier,
  }));
}
