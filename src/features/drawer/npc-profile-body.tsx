import type { Faction, Npc } from "@/contracts";
import { meterAxisLabel } from "./npc-meter-label";
import { resolveNpcFactionStanding } from "./npc-faction-standing";
import { ScoreMeter } from "./score-meter";

/** Shared People-card body for Codex and in-play NPC sheets. */
export function NpcProfileBody({
  npc,
  factions,
}: {
  npc: Npc;
  factions?: readonly Faction[];
}) {
  const faction = factions ? resolveNpcFactionStanding(npc, factions) : null;

  return (
    <>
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

      {npc.lastInteraction && (
        <p className="mt-3 text-sm leading-relaxed">{npc.lastInteraction}</p>
      )}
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
    </>
  );
}