import "server-only";
import type { WorldFixture } from "./pells-landing";

/** The same world under new ids. `n` goes in the second group of every id, so copies never clash. */
export function copyWorldFixture(fixture: WorldFixture, n: number, title: string): WorldFixture {
  const group = String(n).padStart(4, "0");
  const withNewIds = (value: unknown): unknown => {
    if (typeof value === "string") {
      return value.replace(/^([0-9a-f]{8})-0000-(4000-8000-\d{12})$/, `$1-${group}-$2`);
    }
    if (Array.isArray(value)) return value.map(withNewIds);
    if (value === null || typeof value !== "object" || value instanceof Date) return value;
    return Object.fromEntries(Object.entries(value).map(([key, v]) => [key, withNewIds(v)]));
  };
  const copy = withNewIds(fixture) as WorldFixture;
  return { ...copy, world: { ...copy.world, title } };
}

/** Turn 0 only, for tests that need the opening choices. */
export function copyOpeningWorldFixture(
  fixture: WorldFixture,
  n: number,
  title: string,
): WorldFixture {
  const copy = copyWorldFixture(fixture, n, title);
  const scene0 = copy.scenes.find((scene) => scene.turnNumber === 0);
  if (!scene0) throw new Error("fixture has no opening scene");
  const mara = copy.npcs.find((npc) => npc.name === "Mara Pell");
  if (!mara) throw new Error("fixture has no Mara Pell");
  return {
    ...copy,
    world: {
      ...copy.world,
      title,
      turnCount: 0,
      currentLocation: "Pell's Landing",
      currentTimeLabel: "Day 1, late afternoon",
      rollingSummary: "",
      endedAt: null,
      endedReason: null,
    },
    character: { ...copy.character, currentStatus: "Footsore, otherwise well" },
    npcs: [
      {
        ...mara,
        relationshipScore: 0,
        relationshipLabel: "Stranger",
        lastInteraction: null,
      },
    ],
    inventory: copy.inventory
      .filter((item) => item.name !== "Brass Key")
      .map((item) => (item.name === "Silver Marks" ? { ...item, quantity: 14 } : item)),
    factions: copy.factions.map((faction) => ({
      ...faction,
      score: 0,
      standingLabel: "Unknown",
      notes:
        faction.name === "River Toll Office"
          ? "Collects on every hull that passes the landing."
          : faction.notes,
    })),
    scenes: [scene0],
  };
}
