"use client";

import type { PremiseOption, PremiseMode } from "@/contracts";
import { Shuffle } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  acceptPremise,
  bumpPremiseSeed,
  editDraft,
  premisePolishRequest,
  premisePreviewRequest,
  setPremiseMode,
} from "./draft";
import { FieldError, INPUT, OptionGroup } from "./fields";
import type { Option } from "./options";
import { requestPremisePolish, requestPremisePreview } from "./request-premise";
import type { StepProps } from "./world-creator";

const PREMISE_MODES: readonly Option<PremiseMode>[] = [
  {
    value: "surprise",
    label: "Surprise Me",
    description: "Preview a hook, then reroll if you like.",
  },
  { value: "own", label: "My Own Premise", description: "Write it yourself; polish is optional." },
  {
    value: "pick_three",
    label: "Pick From Three",
    description: "Three distinct angles; choose the one that pulls you in.",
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
    setApiError(null);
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
      setApiError(result.error.message);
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
    const variant = mode === "pick_three" ? "triple" : "single";
    abort.current?.abort();
    const controller = new AbortController();
    abort.current = controller;
    setBusy(true);
    setApiError(null);
    const result = await requestPremisePreview(
      premisePreviewRequest(next, variant),
      controller.signal,
    );
    if (controller.signal.aborted) return;
    setBusy(false);
    if ("error" in result) {
      setApiError(result.error.message);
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

  async function polish() {
    const body = premisePolishRequest(draft);
    if (!body) return;
    setBusy(true);
    setApiError(null);
    const result = await requestPremisePolish(body);
    setBusy(false);
    if ("error" in result) {
      setApiError(result.error.message);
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
        Preview uses the quick free model and does not spend your Model Usage budget. Finalize a
        premise here before the world is generated.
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
          onAccept={(premise) => onChange(acceptPremise(draft, premise, null))}
          onReroll={() => void reroll()}
        />
      )}

      {mode === "pick_three" && (
        <PickThreePanel
          busy={busy}
          options={tripleOptions}
          selectedPremise={draft.premise}
          selectedHook={draft.premiseHookType}
          onDeal={() => void fetchPreview("triple")}
          onPick={(option) => onChange(acceptPremise(draft, option.premise, option.hookType))}
          onReroll={() => void reroll()}
        />
      )}

      {confirmed && mode !== "own" && (
        <p className="rounded-lg border border-line bg-surface p-3 text-sm leading-relaxed">
          <span className="font-medium text-ink">Locked in: </span>
          {draft.premise}
        </p>
      )}

      {errors.premise && mode !== "own" && (
        <FieldError id="error-premise">{errors.premise}</FieldError>
      )}
      {apiError && <FieldError id="premise-api-error">{apiError}</FieldError>}
    </>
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
  onAccept: (premise: string) => void;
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
              onClick={() => onAccept(preview.premise)}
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

function PickThreePanel({
  busy,
  options,
  selectedPremise,
  selectedHook,
  onDeal,
  onPick,
  onReroll,
}: {
  busy: boolean;
  options: PremiseOption[] | null;
  selectedPremise: string;
  selectedHook: PremiseOption["hookType"] | null;
  onDeal: () => void;
  onPick: (option: PremiseOption) => void;
  onReroll: () => void;
}) {
  if (!options) {
    return (
      <button type="button" disabled={busy} onClick={onDeal} className="btn-primary min-h-12">
        {busy ? "Dealing three…" : "Deal three premises"}
      </button>
    );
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
