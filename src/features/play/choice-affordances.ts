import type { Choice, Consequences, RngFrequency, StoryMode } from "@/contracts";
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

export function choicesIncludeRisky(choices: readonly Choice[]): boolean {
  return choices.some((choice) => choice.isRisky);
}

/** Short label on risky choice buttons when dice hints are off. */
export function riskyChoiceShortLabel(): string {
  return "Risky";
}

/**
 * Plain-language explanation from world settings only (no invented stakes).
 * Shown in the choice detail panel and exposed to screen readers.
 */
export function riskyChoiceDetail(
  storyMode: StoryMode,
  rngFrequency: RngFrequency,
  consequences: Consequences,
): string {
  const parts: string[] = [
    "The storyteller flagged this as high stakes or clearly risky compared with your other options.",
  ];

  if (!adventureSystemsEnabled(storyMode)) {
    parts.push("This world emphasizes relationships; dice rolls are not part of play.");
    return parts.join(" ");
  }

  if (rngFrequency === "off") {
    parts.push("Dice are turned off here, so picking this will not trigger a roll.");
    return parts.join(" ");
  }

  if (rngFrequency === "key_moments") {
    parts.push(
      "When you pick this, the game may ask for a d20 roll because dice run at key moments only.",
    );
  } else {
    parts.push("When you pick this, the game may ask for a d20 roll.");
  }

  if (consequences === "hardcore") {
    parts.push("On hardcore consequences, a failed risky roll can end your character.");
  } else if (consequences === "realistic") {
    parts.push(
      "On realistic consequences, failures can leave lasting scars on gear, health, or reputation.",
    );
  } else {
    parts.push("On forgiving consequences, setbacks sting but rarely end the story.");
  }

  return parts.join(" ");
}

/** Optional footer legend when any choice is risky. */
export function riskyFooterLegend(storyMode: StoryMode, rngFrequency: RngFrequency): string {
  if (!adventureSystemsEnabled(storyMode) || rngFrequency === "off") {
    return "Risky = the storyteller marked higher stakes; dice are off in this world.";
  }
  return "Risky = may trigger a d20 roll with bigger consequences on a miss.";
}
