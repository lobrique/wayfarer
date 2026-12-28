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
