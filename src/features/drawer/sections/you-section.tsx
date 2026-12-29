import type { ApiErrorBody, Character, Faction, InventoryItem, WorldSummary } from "@/contracts";
import { adventureSystemsEnabled } from "../story-mode-ui";
import { CharacterSection } from "./character-section";
import { InventorySection } from "./inventory-section";
import { ReputationSection } from "./reputation-section";

export function YouSection({
  worldId,
  character,
  world,
  inventory,
  factions,
  highlightName,
  onInventoryError,
}: {
  worldId: string;
  character: Character;
  world: WorldSummary;
  inventory: InventoryItem[];
  factions: Faction[];
  highlightName?: string;
  onInventoryError?: (error: ApiErrorBody) => void;
}) {
  const showAdventure = adventureSystemsEnabled(world.storyMode);
  return (
    <>
      <CharacterSection character={character} world={world} showAdventure={showAdventure} />
      {showAdventure && (
        <div className="mt-10">
          <InventorySection
            worldId={worldId}
            items={inventory}
            highlightName={highlightName}
            onError={onInventoryError}
          />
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
