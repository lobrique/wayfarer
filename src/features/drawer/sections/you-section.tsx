import type { Character, Faction, InventoryItem, WorldSummary } from "@/contracts";
import { adventureSystemsEnabled } from "../story-mode-ui";
import { CharacterSection } from "./character-section";
import { InventorySection } from "./inventory-section";
import { ReputationSection } from "./reputation-section";

export function YouSection({
  character,
  world,
  inventory,
  factions,
  highlightName,
}: {
  character: Character;
  world: WorldSummary;
  inventory: InventoryItem[];
  factions: Faction[];
  highlightName?: string;
}) {
  const showAdventure = adventureSystemsEnabled(world.storyMode);
  return (
    <>
      <CharacterSection character={character} world={world} />
      {showAdventure && (
        <div className="mt-10">
          <InventorySection items={inventory} highlightName={highlightName} />
        </div>
      )}
      {showAdventure && (
        <div className="mt-10">
          <ReputationSection factions={factions} highlightName={highlightName} />
        </div>
      )}
    </>
  );
}
