"use client";

import { RotateCcw, Sparkles } from "lucide-react";
import type { ModelUsageTier } from "@/contracts";
import { ModelUsageSlider } from "@/features/drawer/model-usage-slider";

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
  return (
    <div className="flex flex-col gap-4 border-b border-line pb-4">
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
          className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-line bg-surface px-3 text-sm disabled:opacity-50"
        >
          <Sparkles className="size-4 shrink-0" aria-hidden />
          Deep Scene
        </button>
        <button
          type="button"
          disabled={disabled || !canUndo}
          onClick={onUndo}
          className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-line bg-surface px-3 text-sm disabled:opacity-50"
        >
          <RotateCcw className="size-4 shrink-0" aria-hidden />
          Undo last turn
        </button>
      </div>
    </div>
  );
}
