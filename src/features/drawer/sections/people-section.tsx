import type { Faction, Npc } from "@/contracts";
import { PortraitCollapsible } from "../portrait-collapsible";
import { useScrollToHighlight } from "../highlight-row";
import { partitionNpcs } from "../partition-npcs";
import { EmptyNote, SectionHeading } from "./section-parts";
import { NpcPeopleCard, npcIsHighlighted } from "./npc-people-card";

const PORTRAIT_COLLAPSED_CARD_THRESHOLD = 4;
const PORTRAIT_COLLAPSED_ELSEWHERE_THRESHOLD = 3;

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
  const compactCards = npcs.length >= PORTRAIT_COLLAPSED_CARD_THRESHOLD;
  const highlightInOthers = others.some((npc) => npcIsHighlighted(npc, highlightName));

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
                compactCards={compactCards}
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
                compactCards={compactCards}
                defaultOpen={others.length < PORTRAIT_COLLAPSED_ELSEWHERE_THRESHOLD}
                openWhen={highlightInOthers}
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
  compactCards,
  defaultOpen = true,
  openWhen,
}: {
  title?: string;
  npcs: Npc[];
  factions: readonly Faction[];
  highlightName?: string;
  compactCards: boolean;
  defaultOpen?: boolean;
  openWhen?: boolean;
}) {
  const list = (
    <ul className="flex flex-col gap-3">
      {npcs.map((npc) => (
        <NpcPeopleCard
          key={npc.id}
          npc={npc}
          factions={factions}
          highlighted={npcIsHighlighted(npc, highlightName)}
          compactPortrait={compactCards}
          openWhen={npcIsHighlighted(npc, highlightName)}
        />
      ))}
    </ul>
  );

  if (!title) return <section>{list}</section>;

  return (
    <PortraitCollapsible
      title={title}
      subtitle={`${npcs.length} character${npcs.length === 1 ? "" : "s"}`}
      defaultOpen={defaultOpen}
      openWhen={openWhen}
    >
      {list}
    </PortraitCollapsible>
  );
}
