import type { Faction, Npc } from "@/contracts";
import { useScrollToHighlight } from "../highlight-row";
import { partitionNpcs } from "../partition-npcs";
import { EmptyNote, SectionHeading } from "./section-parts";
import { NpcPeopleCard, npcIsHighlighted } from "./npc-people-card";

export function PeopleSection({
  npcs,
  factions,
  highlightName,
}: {
  npcs: Npc[];
  factions: readonly Faction[];
  highlightName?: string;
}) {
  const listRef = useScrollToHighlight(highlightName, npcs.length);
  const { inScene, others } = partitionNpcs(npcs);

  return (
    <>
      <SectionHeading>People</SectionHeading>
      {npcs.length === 0 ? (
        <EmptyNote>You have not met anyone yet.</EmptyNote>
      ) : (
        <ul ref={listRef} className="mt-3 list-none space-y-6 p-0">
          {inScene.length > 0 && (
            <li>
              <PeopleGroup
                title={others.length > 0 ? "In this scene" : undefined}
                npcs={inScene}
                factions={factions}
                highlightName={highlightName}
              />
            </li>
          )}
          {others.length > 0 && (
            <li>
              <PeopleGroup
                title={inScene.length > 0 ? "Everyone else" : undefined}
                npcs={others}
                factions={factions}
                highlightName={highlightName}
              />
            </li>
          )}
        </ul>
      )}
    </>
  );
}

function PeopleGroup({
  title,
  npcs,
  factions,
  highlightName,
}: {
  title?: string;
  npcs: Npc[];
  factions: readonly Faction[];
  highlightName?: string;
}) {
  return (
    <section>
      {title && (
        <h4 className="mb-2 text-sm font-medium tracking-wide text-muted uppercase">{title}</h4>
      )}
      <ul className="flex flex-col gap-3">
        {npcs.map((npc) => (
          <NpcPeopleCard
            key={npc.id}
            npc={npc}
            factions={factions}
            highlighted={npcIsHighlighted(npc, highlightName)}
          />
        ))}
      </ul>
    </section>
  );
}
