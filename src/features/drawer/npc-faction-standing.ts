import type { Faction, Npc } from "@/contracts";
import { namesMatch } from "./highlight-row";

export interface NpcFactionStanding {
  factionName: string;
  standingLabel: string;
  score: number;
}

/**
 * v1 rules for tying an NPC row to a faction standing in the People tab:
 * 1. Use `npc.factionName` when it matches a world faction (case-insensitive).
 * 2. Else match a faction whose name appears as a whole word in `npc.role`.
 * 3. Else match a faction name substring in any player-visible known fact.
 */
export function resolveNpcFactionStanding(
  npc: Pick<Npc, "factionName" | "role" | "knownFacts">,
  factions: readonly Faction[],
): NpcFactionStanding | null {
  if (npc.factionName) {
    const direct = factions.find((faction) => namesMatch(faction.name, npc.factionName!));
    if (direct) {
      return {
        factionName: direct.name,
        standingLabel: direct.standingLabel,
        score: direct.score,
      };
    }
  }

  for (const faction of factions) {
    if (roleMentionsFaction(npc.role, faction.name)) {
      return {
        factionName: faction.name,
        standingLabel: faction.standingLabel,
        score: faction.score,
      };
    }
  }

  for (const fact of npc.knownFacts) {
    for (const faction of factions) {
      if (fact.toLowerCase().includes(faction.name.toLowerCase())) {
        return {
          factionName: faction.name,
          standingLabel: faction.standingLabel,
          score: faction.score,
        };
      }
    }
  }

  return null;
}

function roleMentionsFaction(role: string, factionName: string): boolean {
  const roleLower = role.toLowerCase();
  const words = factionName
    .toLowerCase()
    .split(/[\s/–-]+/)
    .filter((word) => word.length >= 4);
  return words.some((word) => roleLower.includes(word));
}
