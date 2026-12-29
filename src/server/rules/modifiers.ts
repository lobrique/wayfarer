import "server-only";
import type { RollModifier, RollTag } from "@/contracts";
import type { ActionCheck } from "@/contracts/server";
import { rollTagSchema } from "@/contracts/traits";
import { traitModifiersForRoll, type FortuneLedger, type TraitForRoll } from "./trait-modifiers";

export type RollRequest = NonNullable<ActionCheck["roll"]>;

/** The saved state that can affect a roll. Database rows and snapshots both fit. */
export interface RollState {
  character: { traits: readonly TraitForRoll[] };
  inventory: readonly { name: string; isKeyItem: boolean }[];
  npcs: readonly { name: string; relationshipScore: number; isActive: boolean }[];
  factions: readonly { name: string; score: number }[];
}

export interface TraitModifierSource {
  name: string;
  rollTags: RollTag[];
}

export interface ModifierSources {
  traits: TraitModifierSource[];
  items: string[];
  npcs: string[];
  factions: string[];
}

const usableItems = (state: RollState) => state.inventory.filter((item) => item.isKeyItem);
const presentNpcs = (state: RollState) => state.npcs.filter((npc) => npc.isActive);

function parseRollTag(tag: string): RollTag | null {
  const parsed = rollTagSchema.safeParse(tag);
  return parsed.success ? parsed.data : null;
}

/** The names an action check may cite. List them in its prompt; any other name earns nothing. */
export function modifierSources(state: RollState): ModifierSources {
  return {
    traits: state.character.traits.map((trait) => ({
      name: trait.name,
      rollTags: trait.rollTags
        .map((entry) => parseRollTag(entry))
        .filter((entry): entry is RollTag => entry !== null),
    })),
    items: usableItems(state).map((item) => item.name),
    npcs: presentNpcs(state).map((npc) => npc.name),
    factions: state.factions.map((faction) => faction.name),
  };
}

const normalize = (name: string) => name.trim().toLowerCase();

function findByName<T>(rows: readonly T[], nameOf: (row: T) => string, name: string | null) {
  if (name === null) return undefined;
  return rows.find((row) => normalize(nameOf(row)) === normalize(name));
}

/** At most one modifier per source except traits, which may stack to the cap. */
export function rollModifiers(
  roll: RollRequest,
  state: RollState,
  fortune: FortuneLedger = { points: 0, spent: 0 },
): RollModifier[] {
  const modifiers = traitModifiersForRoll(
    roll.traits,
    roll.rollTag,
    state.character.traits,
    fortune,
  );

  const item = findByName(usableItems(state), (row) => row.name, roll.item);
  if (item) modifiers.push({ source: "item", label: item.name, value: 2 });

  const npc = findByName(presentNpcs(state), (row) => row.name, roll.npc);
  if (npc && npc.relationshipScore !== 0) {
    modifiers.push({ source: "npc", label: npc.name, value: npc.relationshipScore > 0 ? 1 : -1 });
  }

  const faction = findByName(state.factions, (row) => row.name, roll.faction);
  if (faction && faction.score !== 0) {
    modifiers.push({ source: "faction", label: faction.name, value: faction.score > 0 ? 1 : -1 });
  }

  return modifiers;
}
