import type { ReactNode } from "react";
import type { Player, WorldSummary } from "@/contracts";
import { SectionHeading, Tag } from "./section-parts";

export function CharacterSection({ player, world }: { player: Player; world: WorldSummary }) {
  return (
    <>
      <SectionHeading>{player.name}</SectionHeading>
      {player.bio && <p className="mt-2 font-serif leading-relaxed">{player.bio}</p>}
      <dl className="mt-5 space-y-4">
        <Detail term="Traits">
          <ul className="mt-1 flex flex-wrap gap-2">
            {player.traits.map((trait) => (
              <li key={trait} className="flex">
                <Tag>{trait}</Tag>
              </li>
            ))}
          </ul>
        </Detail>
        {player.currentStatus && <Detail term="Condition">{player.currentStatus}</Detail>}
        <Detail term="Where">{world.currentLocation}</Detail>
        <Detail term="When">{world.currentTimeLabel}</Detail>
        <Detail term="Turns taken">{world.turnCount}</Detail>
        {world.ending && <Detail term="How it ended">{world.ending.reason}</Detail>}
      </dl>
    </>
  );
}

function Detail({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-sm text-muted">{term}</dt>
      <dd>{children}</dd>
    </div>
  );
}
