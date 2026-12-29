import type { Faction } from "@/contracts";
import { namesMatch, useScrollToHighlight } from "../highlight-row";
import { ScoreMeter } from "../score-meter";
import { EmptyNote, SectionHeading } from "./section-parts";

export function ReputationSection({
  factions,
  highlightName,
}: {
  factions: Faction[];
  highlightName?: string;
}) {
  const listRef = useScrollToHighlight(highlightName, factions.length);
  return (
    <>
      <SectionHeading>Reputation</SectionHeading>
      {factions.length === 0 ? (
        <EmptyNote>No group has an opinion of you yet.</EmptyNote>
      ) : (
        <ul ref={listRef} className="divide-y divide-line">
          {factions.map((faction) => (
            <li
              key={faction.id}
              data-highlight={namesMatch(faction.name, highlightName) ? "true" : undefined}
              className="py-5 data-[highlight=true]:-mx-2 data-[highlight=true]:rounded-lg data-[highlight=true]:px-2 data-[highlight=true]:ring-2 data-[highlight=true]:ring-accent motion-reduce:transition-none"
            >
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
