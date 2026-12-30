import type { Scene } from "@/contracts";

/** Fully expanded tail on mobile portrait when the list is long. */
export const PORTRAIT_KEEP_EXPANDED_SCENES = 4;

/** Collapse older scenes only when at least this many are loaded in memory. */
export const PORTRAIT_COMPACT_MIN_LOADED_SCENES = 6;

export type LoadedScenePartition = {
  shouldCompact: boolean;
  collapsed: Scene[];
  expanded: Scene[];
};

/** Split in-memory scenes for portrait compaction (unit-tested; UI decides when to apply). */
export function partitionLoadedScenes(
  scenes: readonly Scene[],
  options: {
    keepExpanded?: number;
    compactWhenAbove?: number;
  } = {},
): LoadedScenePartition {
  const keepExpanded = options.keepExpanded ?? PORTRAIT_KEEP_EXPANDED_SCENES;
  const compactWhenAbove = options.compactWhenAbove ?? PORTRAIT_COMPACT_MIN_LOADED_SCENES;

  if (scenes.length <= compactWhenAbove) {
    return { shouldCompact: false, collapsed: [], expanded: [...scenes] };
  }

  const splitAt = scenes.length - keepExpanded;
  return {
    shouldCompact: true,
    collapsed: scenes.slice(0, splitAt),
    expanded: scenes.slice(splitAt),
  };
}

export function collapsedScenesSummary(collapsed: readonly Scene[]): string {
  if (collapsed.length === 0) return "Earlier scenes";
  const first = collapsed[0]!.turnNumber;
  const last = collapsed[collapsed.length - 1]!.turnNumber;
  if (first === last) return `Earlier scene · Turn ${first.toLocaleString()}`;
  return `Earlier scenes · Turns ${first.toLocaleString()}–${last.toLocaleString()}`;
}
