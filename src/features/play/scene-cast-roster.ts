import type { Npc } from "@/contracts";

/**
 * In-scene cast chips for play: active NPCs with `inScene` set from the latest turn
 * (server syncs from scene `npcsInScene` / name mentions in narration — no new LLM fields).
 */
export function npcsInSceneForCast(npcs: readonly Npc[]): Npc[] {
  return npcs
    .filter((npc) => npc.inScene && npc.isActive)
    .slice()
    .sort((a, b) => a.name.localeCompare(b.name));
}
