"use client";

import { Dices } from "lucide-react";
import type { Choice, RngFrequency, StoryMode } from "@/contracts";
import { choiceShowsDiceHint } from "./choice-affordances";

export function ChoiceButtons({
  choices,
  storyMode,
  rngFrequency,
  disabled,
  onChoice,
}: {
  choices: Choice[];
  storyMode: StoryMode;
  rngFrequency: RngFrequency;
  disabled?: boolean;
  onChoice: (choiceId: string) => void;
}) {
  if (choices.length === 0) return null;

  return (
    <ul className="flex flex-col gap-2" aria-label="Choices">
      {choices.map((choice) => {
        const diceHint = choiceShowsDiceHint(choice, storyMode, rngFrequency);
        const label = diceHint
          ? `Risky choice, may roll dice: ${choice.text}`
          : choice.isRisky
            ? `Risky choice: ${choice.text}`
            : choice.text;

        return (
          <li key={choice.id}>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onChoice(choice.id)}
              aria-label={label}
              className={`min-h-11 w-full rounded-lg border bg-surface px-4 py-3 text-left text-sm leading-snug disabled:opacity-50 ${
                choice.isRisky ? "border-danger/60" : "border-line"
              }`}
            >
              {diceHint && (
                <span className="me-1.5 inline-flex items-center text-danger" aria-hidden>
                  <Dices className="size-4 shrink-0" />
                </span>
              )}
              {choice.isRisky && !diceHint && (
                <span className="me-1.5 text-xs font-medium tracking-wide text-danger uppercase">
                  Risky
                </span>
              )}
              {choice.text}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
