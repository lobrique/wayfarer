import type { Npc } from "@/contracts";
import { type ReactNode } from "react";
import { npcColorClass } from "./npc-color-class";

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Longest names first; Unicode letter boundaries avoid matching names inside longer words. */
export function npcNameHighlightPattern(npcs: readonly Npc[]): RegExp {
  const byName = [...npcs].sort((a, b) => b.name.length - a.name.length);
  const names = byName.map((npc) => escapeRegExp(npc.name)).join("|");
  return new RegExp(`(?<!\\p{L})(${names})(?!\\p{L})`, "giu");
}

export function npcForMatchedNarrativeSegment(
  npcs: readonly Npc[],
  segment: string,
): Npc | undefined {
  const byName = [...npcs].sort((a, b) => b.name.length - a.name.length);
  const lower = segment.toLowerCase();
  return byName.find((row) => {
    if (row.name.toLowerCase() !== lower) return false;
    if (row.name === segment) return true;
    // Case-insensitive for variants like XAREN, but not lowercase common words (guide vs Guide).
    if (segment === segment.toLowerCase() && row.name !== row.name.toLowerCase()) return false;
    return true;
  });
}

/** Split narrative text and wrap known NPC names in tappable, tinted controls. */
export function tintNarrative(
  text: string,
  npcs: readonly Npc[],
  onNpcPress: (npc: Npc) => void,
): ReactNode[] {
  if (!text || npcs.length === 0) return [text];

  const pattern = npcNameHighlightPattern(npcs);

  const parts = text.split(pattern);
  return parts.map((part, index) => {
    const npc = npcForMatchedNarrativeSegment(npcs, part);
    if (!npc) return part;
    return (
      <button
        key={`${npc.id}-${index}`}
        type="button"
        data-testid={`npc-name-${npc.id}`}
        className={`inline cursor-pointer touch-manipulation rounded-sm px-0.5 py-0 align-baseline font-serif font-medium underline decoration-current/40 underline-offset-2 portrait-play:mx-0.5 portrait-play:px-1 ${npcColorClass(npc)}`}
        onClick={() => onNpcPress(npc)}
      >
        {part}
      </button>
    );
  });
}
