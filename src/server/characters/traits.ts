import "server-only";
import type { Db } from "@/db/client";
import { characterTraits } from "@/db/schema";

/** Strength traits from creation chips until C2 supplies pools and flaws. */
export function traitRowsFromNames(characterId: string, names: readonly string[]) {
  return names.map((name) => ({
    characterId,
    traitId: null,
    name: name.trim(),
    type: "strength" as const,
    rollTags: [] as string[],
    modifier: 2,
    npcReaction: "",
    downside: "",
    isCustom: true,
  }));
}

export async function insertCharacterTraits(
  tx: Db,
  characterId: string,
  traitNames: readonly string[],
): Promise<void> {
  if (traitNames.length === 0) return;
  await tx.insert(characterTraits).values(traitRowsFromNames(characterId, traitNames));
}

export function traitNamesFromRows(rows: readonly { name: string }[]): string[] {
  return rows.map((row) => row.name);
}
