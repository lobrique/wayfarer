"use client";

import { RotateCcw, SlidersHorizontal, Sparkles } from "lucide-react";
import { useId, useState } from "react";
import type { ModelUsageTier } from "@/contracts";
import { ModelUsageSlider } from "@/features/drawer/model-usage-slider";
import { MODEL_USAGE } from "@/features/drawer/setting-options";

export function PlayControls({
  modelUsageTier,
  onModelUsageTierChange,
  deepScene,
  onDeepSceneChange,
  canUndo,
  onUndo,
  disabled,
}: {
  modelUsageTier: ModelUsageTier;
  onModelUsageTierChange: (tier: ModelUsageTier) => void;
  deepScene: boolean;
  onDeepSceneChange: (on: boolean) => void;
  canUndo: boolean;
  onUndo: () => void;
  disabled?: boolean;
}) {
  const panelId = useId();
  const [open, setOpen] = useState(false);

  const summaryParts = [MODEL_USAGE[modelUsageTier].label];
  if (deepScene) summaryParts.push("Deep Scene");

  return (
    <div className="flex flex-col">
      <button
        type="button"
        disabled={disabled}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((current) => !current)}
        className="inline-flex min-h-11 w-full items-center justify-between gap-2 rounded-lg border border-line bg-surface px-3 text-sm disabled:opacity-50"
      >
        <span className="inline-flex items-center gap-2">
          <SlidersHorizontal className="size-4 shrink-0" aria-hidden />
          Turn options
        </span>
        {!open && <span className="truncate text-muted">{summaryParts.join(" · ")}</span>}
      </button>
      {open && (
        <div
          id={panelId}
          className="mt-2 flex flex-col gap-3 rounded-lg border border-line bg-surface px-3 py-3"
        >
          <ModelUsageSlider
            value={modelUsageTier}
            onChange={onModelUsageTierChange}
            disabled={disabled}
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={disabled}
              aria-pressed={deepScene}
              onClick={() => onDeepSceneChange(!deepScene)}
              className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg border border-line bg-canvas px-3 text-sm disabled:opacity-50"
            >
              <Sparkles className="size-4 shrink-0" aria-hidden />
              Deep Scene
            </button>
            <button
              type="button"
              disabled={disabled || !canUndo}
              onClick={onUndo}
              className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg border border-line bg-canvas px-3 text-sm disabled:opacity-50"
            >
              <RotateCcw className="size-4 shrink-0" aria-hidden />
              Undo last turn
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
