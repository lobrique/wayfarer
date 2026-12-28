import type { Faction } from "@/contracts";
import { ScoreMeter } from "../score-meter";
import { EmptyNote, SectionHeading } from "./section-parts";

export function ReputationSection({ factions }: { factions: Faction[] }) {
  return (
    <>
      <SectionHeading>Reputation</SectionHeading>
      {factions.length === 0 ? (
        <EmptyNote>No group has an opinion of you yet.</EmptyNote>
      ) : (
        <ul className="divide-y divide-line">
          {factions.map((faction) => (
            <li key={faction.id} className="py-5">
              <h4 className="font-serif text-lg font-medium">{faction.name}</h4>
              <ScoreMeter
                name={`Reputation with ${faction.name}`}
                score={faction.score}
                standing={faction.standingLabel}
              />
              {faction.notes && <p className="mt-3 text-muted">{faction.notes}</p>}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
