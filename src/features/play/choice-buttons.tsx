"use client";

import { Dices, Info } from "lucide-react";
import { useId, useState } from "react";
import type { Choice, Consequences, RngFrequency, StoryMode } from "@/contracts";
import {
  choiceShowsDiceHint,
  riskyChoiceDetail,
  riskyChoiceShortLabel,
} from "./choice-affordances";

export function ChoiceButtons({
  choices,
  storyMode,
  rngFrequency,
  consequences,
  disabled,
  onChoice,
}: {
  choices: Choice[];
  storyMode: StoryMode;
  rngFrequency: RngFrequency;
  consequences: Consequences;
  disabled?: boolean;
  onChoice: (choiceId: string) => void;
}) {
  if (choices.length === 0) return null;

  return (
    <ul className="flex flex-col gap-2" aria-label="Choices">
      {choices.map((choice) => (
        <ChoiceRow
          key={choice.id}
          choice={choice}
          storyMode={storyMode}
          rngFrequency={rngFrequency}
          consequences={consequences}
          disabled={disabled}
          onChoice={onChoice}
        />
      ))}
    </ul>
  );
}

function ChoiceRow({
  choice,
  storyMode,
  rngFrequency,
  consequences,
  disabled,
  onChoice,
}: {
  choice: Choice;
  storyMode: StoryMode;
  rngFrequency: RngFrequency;
  consequences: Consequences;
  disabled?: boolean;
  onChoice: (choiceId: string) => void;
}) {
  const detailId = useId();
  const [detailOpen, setDetailOpen] = useState(false);
  const diceHint = choiceShowsDiceHint(choice, storyMode, rngFrequency);
  const risky = choice.isRisky;
  const detailCopy = riskyChoiceDetail(choice, storyMode, rngFrequency, consequences);
  const storyStakes = Boolean(choice.riskReason?.trim());

  const label = diceHint
    ? `Risky choice, may roll dice: ${choice.text}`
    : risky
      ? `Risky choice: ${choice.text}`
      : choice.text;

  if (!risky) {
    return (
      <li>
        <button
          type="button"
          disabled={disabled}
          onClick={() => onChoice(choice.id)}
          aria-label={label}
          className="min-h-11 w-full rounded-lg border border-line bg-surface px-4 py-3 text-left text-sm leading-snug disabled:opacity-50"
        >
          {choice.text}
        </button>
      </li>
    );
  }

  return (
    <li className="flex flex-col gap-1">
      <div
        className={`flex items-stretch overflow-hidden rounded-lg border bg-surface ${
          risky ? "border-danger/60" : "border-line"
        }`}
      >
        <button
          type="button"
          disabled={disabled}
          onClick={() => onChoice(choice.id)}
          aria-label={label}
          aria-describedby={detailId}
          className="min-h-11 min-w-0 flex-1 px-4 py-3 text-left text-sm leading-snug disabled:opacity-50"
        >
          {diceHint && (
            <span className="me-1.5 inline-flex items-center text-danger" aria-hidden>
              <Dices className="size-4 shrink-0" />
            </span>
          )}
          {!diceHint && (
            <span className="me-1.5 text-xs font-medium tracking-wide text-danger uppercase">
              {riskyChoiceShortLabel()}
            </span>
          )}
          {choice.text}
        </button>
        <button
          type="button"
          disabled={disabled}
          aria-label={
            storyStakes ? "Why is this risky in the story?" : "Why is this choice marked risky?"
          }
          aria-expanded={detailOpen}
          aria-controls={detailId}
          onClick={() => setDetailOpen((open) => !open)}
          className="flex min-h-11 w-11 shrink-0 items-center justify-center border-l border-danger/45 bg-danger/10 text-danger disabled:opacity-50 portrait-play:w-12 portrait-play:bg-danger/15"
        >
          <Info className="size-4 shrink-0" aria-hidden />
        </button>
      </div>
      <p
        id={detailId}
        className={`text-xs leading-relaxed ${detailOpen ? "px-1 text-ink" : "sr-only"} ${storyStakes ? "" : "text-muted"}`}
      >
        {detailCopy}
      </p>
    </li>
  );
}
