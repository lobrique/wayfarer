import type { Npc } from "@/contracts";
import { type ReactNode } from "react";
import { npcColorClass } from "./npc-color-class";

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Split narrative text and wrap known NPC names in tappable, tinted controls. */
export function tintNarrative(
  text: string,
  npcs: readonly Npc[],
  onNpcPress: (npc: Npc) => void,
): ReactNode[] {
  if (!text || npcs.length === 0) return [text];

  const byName = [...npcs].sort((a, b) => b.name.length - a.name.length);
  const pattern = new RegExp(`(${byName.map((npc) => escapeRegExp(npc.name)).join("|")})`, "gi");

  const parts = text.split(pattern);
  return parts.map((part, index) => {
    const npc = byName.find((row) => row.name.toLowerCase() === part.toLowerCase());
    if (!npc) return part;
    return (
      <button
        key={`${npc.id}-${index}`}
        type="button"
        data-testid={`npc-name-${npc.id}`}
        className={`inline cursor-pointer touch-manipulation rounded-sm px-0.5 py-0 align-baseline font-serif font-medium underline decoration-current/40 underline-offset-2 ${npcColorClass(npc)}`}
        onClick={() => onNpcPress(npc)}
      >
        {part}
      </button>
    );
  });
}
