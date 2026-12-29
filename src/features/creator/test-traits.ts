import { entryFromPool } from "./draft";
import { poolTraitByName } from "./trait-pools";

const named = (name: string) => {
  const trait = poolTraitByName(name);
  if (!trait) throw new Error(`Missing pool trait ${name}`);
  return entryFromPool(trait);
};

/** Traits used in unit and integration tests. */
export const TEST_TRAITS = [named("Observant"), named("Stubborn")] as const;
