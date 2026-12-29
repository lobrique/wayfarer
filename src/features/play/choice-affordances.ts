import type { Choice, RngFrequency, StoryMode } from "@/contracts";
import { adventureSystemsEnabled } from "@/features/drawer/story-mode-ui";

/** Dice hints on risky choices follow story mode and the world's dice setting. */
export function diceHintsEnabled(storyMode: StoryMode, rngFrequency: RngFrequency): boolean {
  return adventureSystemsEnabled(storyMode) && rngFrequency !== "off";
}

export function choiceShowsDiceHint(
  choice: Choice,
  storyMode: StoryMode,
  rngFrequency: RngFrequency,
): boolean {
  return choice.isRisky && diceHintsEnabled(storyMode, rngFrequency);
}
