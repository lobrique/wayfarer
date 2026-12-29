import type { Npc } from "@/contracts";

export interface NpcGroups {
  inScene: Npc[];
  others: Npc[];
}

/** Active in-scene NPCs first; everyone else after (inactive last). */
export function partitionNpcs(npcs: readonly Npc[]): NpcGroups {
  const inScene: Npc[] = [];
  const others: Npc[] = [];

  for (const npc of npcs) {
    if (npc.inScene && npc.isActive) inScene.push(npc);
    else others.push(npc);
  }

  const byName = (a: Npc, b: Npc) =>
    a.name.localeCompare(b.name, undefined, { sensitivity: "base" });
  inScene.sort(byName);
  others.sort((a, b) => {
    if (a.isActive !== b.isActive) return a.isActive ? -1 : 1;
    return byName(a, b);
  });

  return { inScene, others };
}
