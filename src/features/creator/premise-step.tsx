"use client";

import type { PremiseOption, PremiseMode } from "@/contracts";
import { Dices, Shuffle } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  acceptPremise,
  bumpPremiseSeed,
  editDraft,
  premisePolishRequest,
  premisePreviewRequest,
  setPremiseMode,
} from "./draft";
import { formatPlayerErrorBrief } from "@/features/player-error-copy";
import { FieldError, INPUT, OptionGroup } from "./fields";
import type { Option } from "./options";
import { rollForItPremise } from "./premise-rolls";
import {
  requestPremisePolish,
  requestPremisePreview,
  requestPremisePreviewTripleStream,
} from "./request-premise";
import type { StepProps } from "./creator-wizard";

const PREMISE_MODES: readonly Option<PremiseMode>[] = [
  {
    value: "surprise",
    label: "Surprise",
    description: "Preview a hook, then reroll if you like.",
    paceNote: "One premise preview when you generate.",
  },
  {
    value: "own",
    label: "My own",
    description: "Write it yourself; polish is optional.",
    paceNote: "Fastest — no preview unless you ask to polish.",
  },
  {
    value: "pick_three",
    label: "Pick from 3",
    description: "Three distinct angles; choose the one that pulls you in.",
    paceNote: "Slowest — three premise previews in one go.",
  },
  {
    value: "roll_for_it",
    label: "Roll For It",
    description: "Table rolls mix preset, structure, and hook—no model call.",
    paceNote: "Fast — local rolls, no premise preview call.",
  },
];

export function PremiseStep({ draft, onChange, errors }: StepProps) {
  const [busy, setBusy] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [singlePreview, setSinglePreview] = useState<{
    premise: string;
    centralConflict: string;
  } | null>(null);
  const [tripleOptions, setTripleOptions] = useState<PremiseOption[] | null>(null);
  const [pickProgress, setPickProgress] = useState<{
    draftingIndex: number | null;
    partial: PremiseOption[];
  }>({ draftingIndex: null, partial: [] });
  const [rolled, setRolled] = useState<ReturnType<typeof rollForItPremise> | null>(null);
  const abort = useRef<AbortController | null>(null);

  useEffect(
    () => () => {
      abort.current?.abort();
    },
    [],
  );

  const mode = draft.premiseMode;

  function resetPreview() {
    setSinglePreview(null);
    setTripleOptions(null);
    setPickProgress({ draftingIndex: null, partial: [] });
    setRolled(null);
    setApiError(null);
  }

  async function runTriplePreview(seedDraft: typeof draft) {
    abort.current?.abort();
    const controller = new AbortController();
    abort.current = controller;
    setBusy(true);
    setApiError(null);
    setTripleOptions(null);
    setPickProgress({ draftingIndex: 0, partial: [] });
    const result = await requestPremisePreviewTripleStream(
      premisePreviewRequest(seedDraft, "triple"),
      {
        onDrafting: (optionIndex) =>
          setPickProgress((prev) => ({ ...prev, draftingIndex: optionIndex })),
        onOption: (optionIndex, option) =>
          setPickProgress((prev) => {
            const partial = [...prev.partial];
            partial[optionIndex] = option;
            return { draftingIndex: optionIndex, partial };
          }),
      },
      controller.signal,
    );
    if (controller.signal.aborted) return;
    setBusy(false);
    setPickProgress({ draftingIndex: null, partial: [] });
    if ("error" in result) {
      setApiError(formatPlayerErrorBrief(result.error));
      return;
    }
    if (result.preview.variant === "triple") {
      setTripleOptions(result.preview.options);
    }
  }

  function switchMode(next: PremiseMode) {
    resetPreview();
    onChange(setPremiseMode(draft, next));
  }

  async function fetchPreview(variant: "single" | "triple") {
    abort.current?.abort();
    const controller = new AbortController();
    abort.current = controller;
    setBusy(true);
    setApiError(null);
    const result = await requestPremisePreview(
      premisePreviewRequest(draft, variant),
      controller.signal,
    );
    if (controller.signal.aborted) return;
    setBusy(false);
    if ("error" in result) {
      setApiError(formatPlayerErrorBrief(result.error));
      return;
    }
    const { preview } = result;
    if (preview.variant === "triple") {
      setTripleOptions(preview.options);
      setSinglePreview(null);
    } else {
      setSinglePreview({
        premise: preview.premise,
        centralConflict: preview.centralConflict,
      });
      setTripleOptions(null);
    }
  }

  async function reroll() {
    const next = bumpPremiseSeed(draft);
    onChange(next);
    resetPreview();
    if (mode === "pick_three") {
      await runTriplePreview(next);
      return;
    }
    abort.current?.abort();
    const controller = new AbortController();
    abort.current = controller;
    setBusy(true);
    setApiError(null);
    const result = await requestPremisePreview(
      premisePreviewRequest(next, "single"),
      controller.signal,
    );
    if (controller.signal.aborted) return;
    setBusy(false);
    if ("error" in result) {
      setApiError(formatPlayerErrorBrief(result.error));
      return;
    }
    const { preview } = result;
    if (preview.variant === "single") {
      setSinglePreview({
        premise: preview.premise,
        centralConflict: preview.centralConflict,
      });
      setTripleOptions(null);
    }
  }

  function rollTables() {
    setRolled(
      rollForItPremise(
        draft.preset,
        draft.settings.structure,
        draft.premisePreviewSeed,
        draft.name,
      ),
    );
    setApiError(null);
  }

  function rerollTables() {
    const next = bumpPremiseSeed(draft);
    onChange(next);
    setRolled(
      rollForItPremise(next.preset, next.settings.structure, next.premisePreviewSeed, next.name),
    );
  }

  async function polish() {
    const body = premisePolishRequest(draft);
    if (!body) return;
    setBusy(true);
    setApiError(null);
    const result = await requestPremisePolish(body);
    setBusy(false);
    if ("error" in result) {
      setApiError(formatPlayerErrorBrief(result.error));
      return;
    }
    onChange(acceptPremise(draft, result.polished.premise, null));
  }

  const confirmed = draft.premise.trim().length > 0;

  return (
    <>
      <OptionGroup
        legend="Opening premise"
        name="premise-mode"
        layout="list"
        options={PREMISE_MODES}
        value={mode}
        onChange={switchMode}
      />

      <p className="text-sm text-muted">
        Preview uses the quick free model and does not spend your Model Usage budget. Roll For It
        uses local tables only. Finalize a premise and central conflict before the world is
        generated.
      </p>

      {mode === "own" && (
        <div>
          <textarea
            id="field-premise"
            aria-label="Your premise"
            aria-invalid={errors.premise ? true : undefined}
            aria-describedby={errors.premise ? "error-premise" : undefined}
            rows={5}
            maxLength={2000}
            value={draft.premise}
            onChange={(event) =>
              onChange(editDraft(draft, { premise: event.target.value, premiseHookType: null }))
            }
            placeholder="A lighthouse keeper finds the lamp already lit."
            className={`${INPUT} py-3`}
          />
          {errors.premise && <FieldError id="error-premise">{errors.premise}</FieldError>}
          <button
            type="button"
            disabled={busy || !draft.premise.trim()}
            onClick={() => void polish()}
            className="mt-3 min-h-11 w-full rounded-lg border border-line bg-surface text-sm font-medium disabled:opacity-50"
          >
            {busy ? "Working…" : "Polish wording (optional)"}
          </button>
        </div>
      )}

      {mode === "surprise" && (
        <SurprisePanel
          busy={busy}
          confirmed={confirmed}
          active={draft.premise}
          preview={singlePreview}
          onReveal={() => void fetchPreview("single")}
          onAccept={(premise, centralConflict) =>
            onChange(acceptPremise(draft, premise, null, centralConflict))
          }
          onReroll={() => void reroll()}
        />
      )}

      {mode === "pick_three" && (
        <PickThreePanel
          busy={busy}
          options={tripleOptions}
          progress={pickProgress}
          selectedPremise={draft.premise}
          selectedHook={draft.premiseHookType}
          onDeal={() => void runTriplePreview(draft)}
          onPick={(option) =>
            onChange(acceptPremise(draft, option.premise, option.hookType, option.centralConflict))
          }
          onReroll={() => void reroll()}
        />
      )}

      {mode === "roll_for_it" && (
        <RollForItPanel
          busy={busy}
          rolled={rolled}
          active={draft.premise}
          confirmed={confirmed}
          onRoll={rollTables}
          onAccept={(premise, hookType, centralConflict) =>
            onChange(acceptPremise(draft, premise, hookType, centralConflict))
          }
          onReroll={rerollTables}
        />
      )}

      {confirmed && mode !== "own" && (
        <p className="rounded-lg border border-line bg-surface p-3 text-sm leading-relaxed">
          <span className="font-medium text-ink">Locked in: </span>
          {draft.premise}
        </p>
      )}

      {(draft.premise.trim() || mode === "own") && (
        <CentralConflictField
          value={draft.centralConflict}
          error={errors.centralConflict}
          onChange={(centralConflict) => onChange(editDraft(draft, { centralConflict }))}
        />
      )}

      {errors.premise && mode !== "own" && (
        <FieldError id="error-premise">{errors.premise}</FieldError>
      )}
      {apiError && <FieldError id="premise-api-error">{apiError}</FieldError>}
    </>
  );
}

function CentralConflictField({
  value,
  error,
  onChange,
}: {
  value: string;
  error?: string;
  onChange: (value: string) => void;
}) {
  return (
    <div className="mt-2">
      <label htmlFor="field-central-conflict" className="font-medium">
        Central conflict
      </label>
      <p className="text-sm text-muted">
        One sentence the opening should push on—visible in settings after you create the world.
      </p>
      <input
        id="field-central-conflict"
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? "error-central-conflict" : undefined}
        maxLength={240}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Duty and desire want the same weekend."
        className={`${INPUT} mt-2 h-12`}
      />
      {error && <FieldError id="error-central-conflict">{error}</FieldError>}
    </div>
  );
}

function SurprisePanel({
  busy,
  confirmed,
  active,
  preview,
  onReveal,
  onAccept,
  onReroll,
}: {
  busy: boolean;
  confirmed: boolean;
  active: string;
  preview: { premise: string; centralConflict: string } | null;
  onReveal: () => void;
  onAccept: (premise: string, centralConflict: string) => void;
  onReroll: () => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      {!preview ? (
        <button type="button" disabled={busy} onClick={onReveal} className="btn-primary min-h-12">
          {busy ? "Finding a hook…" : "Preview a surprise premise"}
        </button>
      ) : (
        <>
          <div className="rounded-lg border border-line bg-surface p-4">
            <p className="prose-story text-sm leading-relaxed">{preview.premise}</p>
            <p className="mt-3 text-xs text-muted">Central tension: {preview.centralConflict}</p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              disabled={busy}
              onClick={() => onAccept(preview.premise, preview.centralConflict)}
              className="btn-primary min-h-12 flex-1"
            >
              {active === preview.premise && confirmed ? "Using this premise" : "Use this premise"}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={onReroll}
              className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full border border-line bg-surface px-4 text-sm font-medium"
            >
              <Shuffle aria-hidden className="size-4" />
              Try another
            </button>
          </div>
        </>
      )}
    </div>
  );
}

function RollForItPanel({
  busy,
  rolled,
  active,
  confirmed,
  onRoll,
  onAccept,
  onReroll,
}: {
  busy: boolean;
  rolled: ReturnType<typeof rollForItPremise> | null;
  active: string;
  confirmed: boolean;
  onRoll: () => void;
  onAccept: (premise: string, hookType: PremiseOption["hookType"], centralConflict: string) => void;
  onReroll: () => void;
}) {
  return (
    <div className="flex flex-col gap-3">
      {!rolled ? (
        <button type="button" disabled={busy} onClick={onRoll} className="btn-primary min-h-12">
          Roll premise tables
        </button>
      ) : (
        <>
          <div className="rounded-lg border border-line bg-surface p-4">
            <p className="font-serif text-lg font-medium">{rolled.label}</p>
            <p className="mt-2 prose-story text-sm leading-relaxed">{rolled.premise}</p>
            <p className="mt-3 text-xs text-muted">Central tension: {rolled.centralConflict}</p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              disabled={busy}
              onClick={() => onAccept(rolled.premise, rolled.hookType, rolled.centralConflict)}
              className="btn-primary min-h-12 flex-1"
            >
              {active === rolled.premise && confirmed ? "Using this roll" : "Use this roll"}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={onReroll}
              className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-full border border-line bg-surface px-4 text-sm font-medium"
            >
              <Dices aria-hidden className="size-4" />
              Roll again
            </button>
          </div>
        </>
      )}
    </div>
  );
}

function PickThreePanel({
  busy,
  options,
  progress,
  selectedPremise,
  selectedHook,
  onDeal,
  onPick,
  onReroll,
}: {
  busy: boolean;
  options: PremiseOption[] | null;
  progress: { draftingIndex: number | null; partial: PremiseOption[] };
  selectedPremise: string;
  selectedHook: PremiseOption["hookType"] | null;
  onDeal: () => void;
  onPick: (option: PremiseOption) => void;
  onReroll: () => void;
}) {
  const displayOptions = options ?? progress.partial.filter(Boolean);
  if (!options && !busy) {
    return (
      <button type="button" disabled={busy} onClick={onDeal} className="btn-primary min-h-12">
        Deal three premises
      </button>
    );
  }

  if (busy && !options) {
    const drafting = progress.draftingIndex === null ? 0 : Math.min(progress.draftingIndex, 2);
    const filled = progress.partial.filter(Boolean).length;
    const percent = Math.round(((filled + (progress.draftingIndex !== null ? 0.35 : 0)) / 3) * 100);
    return (
      <div className="flex flex-col gap-3" aria-busy="true" aria-live="polite">
        <p className="text-sm font-medium text-ink">Drafting option {drafting + 1} of 3…</p>
        <div
          className="h-2 w-full overflow-hidden rounded-full bg-line"
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
        >
          <div
            className="h-full rounded-full bg-accent transition-[width] duration-300"
            style={{ width: `${Math.max(percent, 8)}%` }}
          />
        </div>
        {displayOptions.length > 0 && (
          <div className="flex flex-col gap-2 opacity-90">
            {displayOptions.map((option, index) => (
              <div
                key={`partial-${option.hookType}-${index}`}
                className="rounded-lg border border-line bg-surface p-4"
              >
                <p className="font-serif text-lg font-medium">{option.label}</p>
                <p className="mt-2 text-sm leading-relaxed text-muted">{option.premise}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (!options) {
    return null;
  }

  return (
    <div className="flex flex-col gap-2">
      {options.map((option) => {
        const picked = selectedPremise === option.premise && selectedHook === option.hookType;
        return (
          <label
            key={`${option.hookType}-${option.label}`}
            className={`flex cursor-pointer flex-col gap-2 rounded-lg border p-4 ${
              picked ? "border-accent bg-surface" : "border-line bg-canvas"
            }`}
          >
            <input
              type="radio"
              name="premise-option"
              className="sr-only"
              checked={picked}
              onChange={() => onPick(option)}
            />
            <span className="font-serif text-lg font-medium">{option.label}</span>
            <span className="text-sm leading-relaxed text-muted">{option.premise}</span>
            <span className="text-xs text-muted">Central tension: {option.centralConflict}</span>
          </label>
        );
      })}
      <button
        type="button"
        disabled={busy}
        onClick={onReroll}
        className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-line bg-surface px-4 text-sm font-medium"
      >
        <Shuffle aria-hidden className="size-4" />
        Deal three new ones
      </button>
    </div>
  );
}
