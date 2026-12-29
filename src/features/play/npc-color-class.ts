import type { Npc } from "@/contracts";
import { NPC_COLOR_COUNT } from "@/contracts/npc-colors";

const classes = [
  "text-npc-0",
  "text-npc-1",
  "text-npc-2",
  "text-npc-3",
  "text-npc-4",
  "text-npc-5",
  "text-npc-6",
  "text-npc-7",
] as const;

export function npcColorClass(npc: Pick<Npc, "colorIndex">): string {
  const index = Math.min(Math.max(0, npc.colorIndex), NPC_COLOR_COUNT - 1);
  return classes[index]!;
}
