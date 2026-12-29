import type { Npc } from "@/contracts";
import { namesMatch, useScrollToHighlight } from "../highlight-row";
import { ScoreMeter } from "../score-meter";
import { EmptyNote, SectionHeading, Tag } from "./section-parts";

export function PeopleSection({
  npcs,
  highlightName,
}: {
  npcs: Npc[];
  highlightName?: string;
}) {
  const listRef = useScrollToHighlight(highlightName, npcs.length);
  return (
    <>
      <SectionHeading>People</SectionHeading>
      {npcs.length === 0 ? (
        <EmptyNote>You have not met anyone yet.</EmptyNote>
      ) : (
        <ul ref={listRef} className="divide-y divide-line">
          {npcs.map((npc) => (
            <li
              key={npc.id}
              data-highlight={namesMatch(npc.name, highlightName) ? "true" : undefined}
              className="py-5 data-[highlight=true]:-mx-2 data-[highlight=true]:rounded-lg data-[highlight=true]:px-2 data-[highlight=true]:ring-2 data-[highlight=true]:ring-accent motion-reduce:transition-none"
            >
              <div className="flex items-start justify-between gap-3">
                <h4 className="font-serif text-lg font-medium">{npc.name}</h4>
                {!npc.isActive && <Tag>No longer around</Tag>}
              </div>
              <p className="text-sm text-muted">{npc.role}</p>
              <ScoreMeter
                name={`Relationship with ${npc.name}`}
                score={npc.relationshipScore}
                standing={npc.relationshipLabel}
              />
              {npc.lastInteraction && <p className="mt-3">{npc.lastInteraction}</p>}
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
          ))}
        </ul>
      )}
    </>
  );
}
