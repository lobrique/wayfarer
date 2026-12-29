import type { Npc, StateChange } from "@/contracts";
import { namesMatch } from "@/features/drawer/highlight-row";
import { npcColorClass } from "./npc-color-class";

export function npcForStateChange(change: StateChange, npcs: readonly Npc[]): Npc | undefined {
  if (change.kind !== "npc_met" && change.kind !== "relationship") return undefined;
  return npcs.find((npc) => namesMatch(npc.name, change.name));
}

/** Pill chrome: neutral by default; NPC tint + meet emphasis on mobile portrait. */
export function stateChangePillClassName(change: StateChange, npc: Npc | undefined): string {
  const neutral =
    "min-h-11 rounded-full border border-line bg-surface px-3 py-1.5 text-sm text-muted hover:border-accent hover:text-ink";
  if (!npc) return neutral;

  const tint = npcColorClass(npc);
  const portraitNpc = [
    tint,
    "portrait-play:border-current/40 portrait-play:bg-current/10",
    "portrait-play:text-current portrait-play:hover:border-current/60 portrait-play:hover:text-current",
  ].join(" ");

  if (change.kind === "npc_met") {
    return [
      neutral,
      portraitNpc,
      "portrait-play:font-serif portrait-play:font-medium",
      "portrait-play:motion-safe:animate-npc-met-emphasis",
    ].join(" ");
  }

  return [neutral, portraitNpc].join(" ");
}
