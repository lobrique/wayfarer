"use client";

import { useState } from "react";
import type { WorldPreset } from "@/contracts";
import { FieldError } from "@/features/creator/fields";
import { requestTonePreview } from "./request-tone-preview";

export function TonePreviewField({
  preset,
  tone,
  disabled,
}: {
  preset: WorldPreset;
  tone: string;
  disabled?: boolean;
}) {
  const [sample, setSample] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const trimmed = tone.trim();
  const canPreview = trimmed.length > 0 && !disabled;

  async function preview() {
    if (!canPreview) return;
    setBusy(true);
    setError(null);
    const result = await requestTonePreview({ preset, tone: trimmed });
    setBusy(false);
    if ("error" in result) {
      setSample(null);
      setError(result.error.message);
      return;
    }
    setSample(result.preview.sample);
  }

  return (
    <div className="mt-3">
      <p className="text-sm text-muted">Uses a quick free preview. Does not spend model usage.</p>
      <button
        type="button"
        disabled={!canPreview || busy}
        onClick={() => void preview()}
        className="mt-2 min-h-11 w-full rounded-lg border border-line bg-surface text-sm font-medium disabled:opacity-50"
      >
        {busy ? "Previewing…" : sample ? "Preview again" : "Preview tone"}
      </button>
      {sample && (
        <p className="mt-3 rounded-lg border border-line bg-surface p-3 prose-story text-sm whitespace-pre-line">
          {sample}
        </p>
      )}
      {error && (
        <div className="mt-2">
          <FieldError id="tone-preview-error">{error}</FieldError>
        </div>
      )}
    </div>
  );
}
