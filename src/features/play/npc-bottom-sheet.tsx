import type { Npc } from "@/contracts";
import { meterAxisLabel } from "@/features/drawer/npc-meter-label";
import { ScoreMeter } from "@/features/drawer/score-meter";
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
      className="fixed inset-x-0 bottom-0 z-50 max-h-[85dvh] overflow-y-auto rounded-t-2xl border border-line bg-surface pt-4 px-safe pb-[max(1rem,env(safe-area-inset-bottom))] shadow-lg portrait-play:max-h-[75dvh]"
    >
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <h2
            id="npc-sheet-title"
            className={`font-serif text-2xl font-medium ${npcColorClass(npc)}`}
          >
            {npc.name}
          </h2>
          <p className="text-sm text-muted">{npc.role}</p>
        </div>
        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
          className="flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-line"
        >
          <X className="size-5" aria-hidden />
        </button>
      </div>
      {npc.whoSummary && <p className="text-base leading-relaxed">{npc.whoSummary}</p>}
      <div className="mt-4 space-y-3">
        <ScoreMeter
          axis="Trust"
          name={`Trust with ${npc.name}`}
          score={npc.relationshipScore}
          standing={npc.relationshipLabel}
        />
        <ScoreMeter
          axis="Affection"
          name={`Affection for ${npc.name}`}
          score={npc.affectionScore}
          standing={meterAxisLabel(npc.affectionScore, "affection")}
        />
        <ScoreMeter
          axis="Jealousy"
          name={`Jealousy from ${npc.name}`}
          score={npc.jealousyScore}
          standing={meterAxisLabel(npc.jealousyScore, "jealousy")}
        />
      </div>
      {npc.lastInteraction && <p className="mt-3 text-sm leading-relaxed">{npc.lastInteraction}</p>}
      {npc.knownFacts.length > 0 && (
        <>
          <h3 className="mt-4 text-sm text-muted">Remembers</h3>
          <ul className="mt-1 list-disc space-y-1 pl-5 marker:text-muted">
            {npc.knownFacts.map((fact) => (
              <li key={fact}>{fact}</li>
            ))}
          </ul>
        </>
      )}
      {npc.inScene && <p className="mt-4 text-sm text-accent">In this scene</p>}
    </div>
  );
}
