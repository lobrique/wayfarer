"use client";

import { RotateCcw } from "lucide-react";
import { useId, useState, type FormEvent } from "react";
import type {
  ApiErrorBody,
  Choice,
  Consequences,
  ModelUsageStop,
  RngFrequency,
  StoryMode,
} from "@/contracts";
import {
  choicesIncludeRisky,
  riskyChoiceNeedsSettingsLegend,
  riskyFooterLegend,
} from "./choice-affordances";
import { PlayerErrorAlert } from "@/features/player-error-alert";
import { ChoiceButtons } from "./choice-buttons";
import { CollapsiblePlayFooter } from "./collapsible-play-footer";
import { PlayFooterStack } from "./play-footer-stack";
import { PlayControls } from "./play-controls";
import { usePortraitPlayViewport } from "./use-portrait-play-viewport";

export function PlayEndedFooter({
  canUndo,
  onUndo,
  busy,
  error,
}: {
  canUndo: boolean;
  onUndo: () => void;
  busy: boolean;
  error: ApiErrorBody | null;
}) {
  return (
    <div className="flex flex-col gap-2">
      {canUndo && (
        <button
          type="button"
          disabled={busy}
          onClick={onUndo}
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg border border-line bg-surface px-3 text-sm disabled:opacity-50"
        >
          <RotateCcw className="size-4 shrink-0" aria-hidden />
          Undo last turn
        </button>
      )}
      <p className="text-center text-xs text-muted">
        {canUndo
          ? "Undo the last turn, or start a new world from your library."
          : "Start a new world from your library when you are ready."}
      </p>
      {error && <PlayerErrorAlert error={error} />}
    </div>
  );
}

export function PlayFooter({
  choices,
  storyMode,
  rngFrequency,
  consequences,
  modelUsageStop,
  onModelUsageStopChange,
  deepScene,
  onDeepSceneChange,
  canUndo,
  onUndo,
  onChoice,
  onFreeform,
  busy,
  error,
  turnStatusMessage,
  onFooterExpandedChange,
  turnOptionsEnabled,
}: {
  choices: Choice[];
  storyMode: StoryMode;
  rngFrequency: RngFrequency;
  consequences: Consequences;
  modelUsageStop: ModelUsageStop;
  onModelUsageStopChange: (stop: ModelUsageStop) => void;
  deepScene: boolean;
  onDeepSceneChange: (on: boolean) => void;
  canUndo: boolean;
  onUndo: () => void;
  onChoice: (choiceId: string) => void;
  onFreeform: (text: string) => void;
  busy: boolean;
  error: ApiErrorBody | null;
  turnStatusMessage: string | null;
  onFooterExpandedChange?: (expanded: boolean) => void;
  /** Server flag (WAYFARER_TURN_OPTIONS); when false, Turn options are hidden on mobile portrait. */
  turnOptionsEnabled: boolean;
}) {
  const inputId = useId();
  const [freeform, setFreeform] = useState("");
  const portraitPlay = usePortraitPlayViewport();

  const submitFreeform = (event: FormEvent) => {
    event.preventDefault();
    const text = freeform.trim();
    if (!text || busy) return;
    setFreeform("");
    onFreeform(text);
  };

  const showTurnOptions = !(busy && choices.length === 0) && (!portraitPlay || turnOptionsEnabled);
  const compactTurnWait = busy && choices.length === 0;

  if (compactTurnWait) {
    return (
      <div className="flex flex-col gap-2 portrait-play:gap-1">
        {turnStatusMessage && (
          <p
            className="text-center text-sm text-muted portrait-play:py-0.5 portrait-play:text-xs"
            aria-live="polite"
            data-testid="play-turn-status"
          >
            {turnStatusMessage}
          </p>
        )}
        {error && <PlayerErrorAlert error={error} />}
      </div>
    );
  }

  return (
    <CollapsiblePlayFooter
      choiceCount={choices.length}
      busy={busy}
      onExpandedChange={onFooterExpandedChange}
    >
      <PlayFooterStack>
        <div className="flex flex-col gap-3">
          <ChoiceButtons
            choices={choices}
            storyMode={storyMode}
            rngFrequency={rngFrequency}
            consequences={consequences}
            disabled={busy}
            onChoice={onChoice}
          />
          {choicesIncludeRisky(choices) && riskyChoiceNeedsSettingsLegend(choices) && (
            <p className="text-center text-xs leading-snug text-muted portrait-play:text-left">
              {riskyFooterLegend(storyMode, rngFrequency)}
            </p>
          )}
          {choices.length > 0 && (
            <form onSubmit={submitFreeform} className="flex flex-col gap-2">
              <label htmlFor={inputId} className="text-sm text-muted">
                Or describe your own action
              </label>
              <div className="flex gap-2">
                <input
                  id={inputId}
                  type="text"
                  value={freeform}
                  disabled={busy}
                  maxLength={1000}
                  onChange={(event) => setFreeform(event.target.value)}
                  placeholder="Say or do something else…"
                  className="min-h-11 min-w-0 flex-1 rounded-lg border border-line bg-canvas px-3 text-base"
                />
                <button
                  type="submit"
                  disabled={busy || !freeform.trim()}
                  className="min-h-11 shrink-0 rounded-lg bg-accent px-4 text-sm font-medium text-on-accent disabled:opacity-50"
                >
                  Go
                </button>
              </div>
            </form>
          )}
        </div>
        {showTurnOptions && (
          <PlayControls
            modelUsageStop={modelUsageStop}
            onModelUsageStopChange={onModelUsageStopChange}
            deepScene={deepScene}
            onDeepSceneChange={onDeepSceneChange}
            canUndo={canUndo}
            onUndo={onUndo}
            disabled={busy}
          />
        )}
        {turnStatusMessage && (
          <p
            className="text-center text-sm text-muted"
            aria-live="polite"
            data-testid="play-turn-status"
          >
            {turnStatusMessage}
          </p>
        )}
        {error && <PlayerErrorAlert error={error} />}
      </PlayFooterStack>
    </CollapsiblePlayFooter>
  );
}
