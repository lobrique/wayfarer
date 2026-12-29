import type { StoryMode } from "@/contracts";

/** Adventure inventory, reputation, dice, and death UI apply in adventure and both modes. */
export function adventureSystemsEnabled(storyMode: StoryMode): boolean {
  return storyMode !== "relationship";
}
