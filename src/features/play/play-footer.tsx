"use client";

import { RotateCcw } from "lucide-react";
import { useId, useState, type FormEvent } from "react";
import type { Choice, ModelUsageTier } from "@/contracts";
import { PlayControls } from "./play-controls";

export function PlayEndedFooter({
  canUndo,
  onUndo,
  busy,
  errorMessage,
}: {
  canUndo: boolean;
  onUndo: () => void;
  busy: boolean;
  errorMessage: string | null;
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
      {errorMessage && (
        <p role="alert" className="text-sm text-danger">
          {errorMessage}
        </p>
      )}
    </div>
  );
}

export function PlayFooter({
  choices,
  modelUsageTier,
  onModelUsageTierChange,
  deepScene,
  onDeepSceneChange,
  canUndo,
  onUndo,
  onChoice,
  onFreeform,
  busy,
  errorMessage,
}: {
  choices: Choice[];
  modelUsageTier: ModelUsageTier;
  onModelUsageTierChange: (tier: ModelUsageTier) => void;
  deepScene: boolean;
  onDeepSceneChange: (on: boolean) => void;
  canUndo: boolean;
  onUndo: () => void;
  onChoice: (choiceId: string) => void;
  onFreeform: (text: string) => void;
  busy: boolean;
  errorMessage: string | null;
}) {
  const inputId = useId();
  const [freeform, setFreeform] = useState("");

  const submitFreeform = (event: FormEvent) => {
    event.preventDefault();
    const text = freeform.trim();
    if (!text || busy) return;
    setFreeform("");
    onFreeform(text);
  };

  return (
    <div className="flex flex-col gap-3">
      <PlayControls
        modelUsageTier={modelUsageTier}
        onModelUsageTierChange={onModelUsageTierChange}
        deepScene={deepScene}
        onDeepSceneChange={onDeepSceneChange}
        canUndo={canUndo}
        onUndo={onUndo}
        disabled={busy}
      />
      {errorMessage && (
        <p role="alert" className="text-sm text-danger">
          {errorMessage}
        </p>
      )}
      {choices.length > 0 && (
        <ul className="flex flex-col gap-2" aria-label="Choices">
          {choices.map((choice) => (
            <li key={choice.id}>
              <button
                type="button"
                disabled={busy}
                onClick={() => onChoice(choice.id)}
                className="min-h-11 w-full rounded-lg border border-line bg-surface px-4 py-3 text-left text-sm leading-snug disabled:opacity-50"
              >
                {choice.isRisky && (
                  <span className="me-1.5 text-muted" aria-label="Risky">
                    🎲
                  </span>
                )}
                {choice.text}
              </button>
            </li>
          ))}
        </ul>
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
  );
}
