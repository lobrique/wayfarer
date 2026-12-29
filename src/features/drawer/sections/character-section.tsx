import type { ReactNode } from "react";
import type { Character, WorldSummary } from "@/contracts";
import { SectionHeading, Tag } from "./section-parts";

export function CharacterSection({
  character,
  world,
  showAdventure = false,
}: {
  character: Character;
  world: WorldSummary;
  showAdventure?: boolean;
}) {
  return (
    <>
      <SectionHeading>{character.name}</SectionHeading>
      {character.bio && <p className="mt-2 prose-story">{character.bio}</p>}
      <dl className="mt-5 space-y-4">
        <Detail term="Traits">
          <ul className="mt-1 flex flex-wrap gap-2">
            {character.traits.map((trait) => (
              <li key={trait} className="flex">
                <Tag>{trait}</Tag>
              </li>
            ))}
          </ul>
        </Detail>
        {character.currentStatus && <Detail term="Condition">{character.currentStatus}</Detail>}
        {showAdventure && (
          <>
            <Detail term="Coin">{character.coinBalance.toLocaleString("en")}</Detail>
            {character.fortunePoints > 0 && (
              <Detail term="Fortune today">{character.fortunePoints}</Detail>
            )}
          </>
        )}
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
