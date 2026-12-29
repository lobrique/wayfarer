import { isAcademyBranchPreset, type LibraryWorldSummary } from "@/contracts";

/** Academy worlds from the player's library that are safe to fork in guided romance. */
export function filterAcademyBranchSources(
  worlds: readonly LibraryWorldSummary[],
): LibraryWorldSummary[] {
  return worlds.filter((world) => isAcademyBranchPreset(world.preset));
}
