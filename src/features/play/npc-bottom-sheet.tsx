import type { Npc } from "@/contracts";
import { NpcProfileBody } from "@/features/drawer/npc-profile-body";
import { X } from "lucide-react";
import { useEffect } from "react";
import { npcColorClass } from "./npc-color-class";

export function NpcBottomSheet({ npc, onClose }: { npc: Npc; onClose: () => void }) {
  useEffect(() => {
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, []);

  return (
    <>
      <button
        type="button"
        aria-label="Close NPC details"
        className="fixed inset-0 z-40 bg-ink/40"
        onClick={onClose}
      />
      <SheetPanel npc={npc} onClose={onClose} />
    </>
  );
}

function SheetPanel({ npc, onClose }: { npc: Npc; onClose: () => void }) {
  return (
    <div
      role="dialog"
      aria-modal
      aria-labelledby="npc-sheet-title"
      data-testid="npc-bottom-sheet"
      className="fixed inset-x-0 bottom-0 z-50 max-h-[85dvh] min-w-0 overflow-x-hidden overflow-y-auto rounded-t-2xl border border-line bg-surface p-4 pt-4 px-safe pb-[max(1rem,env(safe-area-inset-bottom))] shadow-lg portrait-play:inset-x-auto portrait-play:inset-y-0 portrait-play:right-0 portrait-play:bottom-auto portrait-play:left-auto portrait-play:h-dvh portrait-play:max-h-none portrait-play:w-[min(26rem,92vw)] portrait-play:max-w-none portrait-play:rounded-none portrait-play:rounded-l-2xl portrait-play:border-t-0 portrait-play:border-l portrait-play:pt-[env(safe-area-inset-top)] portrait-play:pr-[env(safe-area-inset-right)]"
    >
      <div className="mx-auto max-w-full min-w-0 portrait-play:mx-0">
        <div className="mb-3 flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2
              id="npc-sheet-title"
              className={`font-serif text-lg font-medium ${npcColorClass(npc)}`}
            >
              {npc.name}
            </h2>
            <p className="text-sm text-muted">{npc.role}</p>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg border border-line"
          >
            <X className="size-5" aria-hidden />
          </button>
        </div>
        <NpcProfileBody npc={npc} />
      </div>
    </div>
  );
}
