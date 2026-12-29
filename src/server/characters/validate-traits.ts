import "server-only";
import type { CharacterTraitEntry, CreateWorldRequest } from "@/contracts";
import { poolTraitById } from "@/features/creator/trait-pools";
import { ApiError } from "@/server/http/api-route";

export function assertValidCharacterTraits(request: CreateWorldRequest): void {
  for (const trait of request.character.traits) {
    if (trait.isCustom) continue;
    const pool = poolTraitById(trait.traitId!);
    if (!pool) {
      throw new ApiError("invalid_request", "Unknown trait id.");
    }
    if (!matchesPool(trait, pool)) {
      throw new ApiError("invalid_request", "Trait does not match the preset pool.");
    }
  }
}

function matchesPool(
  trait: CharacterTraitEntry,
  pool: NonNullable<ReturnType<typeof poolTraitById>>,
): boolean {
  return (
    trait.name === pool.name &&
    trait.type === pool.type &&
    trait.modifier === pool.modifier &&
    trait.npcReaction === pool.npcReaction &&
    trait.downside === pool.downside &&
    arraysEqual(trait.rollTags, pool.rollTags)
  );
}

const arraysEqual = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((value, index) => value === b[index]);
