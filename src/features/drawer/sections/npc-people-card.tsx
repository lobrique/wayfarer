import type { ReactNode } from "react";
import type { Faction, Npc } from "@/contracts";
import { npcAffinityBandClass } from "../npc-affinity-band";
import { npcColorClass } from "@/features/play/npc-color-class";
import { namesMatch } from "../highlight-row";
import { meterAxisLabel } from "../npc-meter-label";
import { resolveNpcFactionStanding } from "../npc-faction-standing";
import { ScoreMeter } from "../score-meter";
import { Tag } from "./section-parts";

export function NpcPeopleCard({
  npc,
  factions,
  highlighted,
}: {
  npc: Npc;
  factions: readonly Faction[];
  highlighted?: boolean;
}) {
  const faction = resolveNpcFactionStanding(npc, factions);
  const tint = npcColorClass(npc);
  const affinityBand = npcAffinityBandClass(npc.relationshipScore);

  return (
    <li
      data-highlight={highlighted ? "true" : undefined}
      className={`rounded-xl border border-line bg-canvas p-4 data-[highlight=true]:ring-2 data-[highlight=true]:ring-accent motion-reduce:transition-none${affinityBand ? ` ${affinityBand}` : ""}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h4 className={`font-serif text-lg font-medium ${tint}`}>{npc.name}</h4>
          <p className="text-sm text-muted">{npc.role}</p>
        </div>
        <div className="flex max-w-full flex-wrap justify-end gap-1.5">
          {npc.isLoveInterest && (
            <NpcBadge className={`border-current/40 ${tint}`}>Love interest</NpcBadge>
          )}
          {npc.inScene && npc.isActive && (
            <NpcBadge className="border-accent text-accent">Here</NpcBadge>
          )}
          {!npc.isActive && <Tag>No longer around</Tag>}
        </div>
      </div>

      {npc.whoSummary && <p className="mt-2 text-sm leading-relaxed text-ink">{npc.whoSummary}</p>}

      {faction && (
        <p className="mt-3 text-sm text-muted">
          <span className="text-ink">{faction.factionName}</span>
          <span aria-hidden> · </span>
          <span>{faction.standingLabel}</span>
        </p>
      )}

      <div className="mt-3 space-y-3">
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
          <h5 className="mt-3 text-sm text-muted">Remembers</h5>
          <ul className="mt-1 list-disc space-y-1 pl-5 marker:text-muted">
            {npc.knownFacts.map((fact) => (
              <li key={fact}>{fact}</li>
            ))}
          </ul>
        </>
      )}
    </li>
  );
}

function NpcBadge({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={`shrink-0 rounded-full border bg-surface px-2.5 py-1 text-sm ${className ?? "border-line text-muted"}`}
    >
      {children}
    </span>
  );
}

export function npcIsHighlighted(npc: Npc, highlightName?: string): boolean {
  return highlightName !== undefined && namesMatch(npc.name, highlightName);
}
