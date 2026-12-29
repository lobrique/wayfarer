"use client";

import { Check } from "lucide-react";
import { useEffect, useState } from "react";
import type { CreateWorldStage, WorldPreset } from "@/contracts";
import type { CreationProgress } from "./create-world";
import { PresetScene } from "./preset-scene";

export const CREATION_STAGES: { stage: CreateWorldStage; label: string }[] = [
  { stage: "world", label: "Shaping the world and its people" },
  { stage: "opening", label: "Writing your opening scene" },
  { stage: "choices", label: "Setting out your first choices" },
  { stage: "saving", label: "Saving your world" },
];

export function formatCreationElapsed(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

function stageIndex(progress: CreationProgress | null): number {
  if (!progress) return 0;
  const index = CREATION_STAGES.findIndex(({ stage }) => stage === progress.stage);
  return index < 0 ? 0 : index;
}

export function CreationProgressView({
  preset,
  progress,
}: {
  preset: WorldPreset;
  progress: CreationProgress | null;
}) {
  const current = stageIndex(progress);
  const activeLabel = CREATION_STAGES[current]!.label;
  const [elapsed, setElapsed] = useState(0);
  const showLocalHint = process.env.NODE_ENV !== "production";

  useEffect(() => {
    const start = Date.now();
    const tick = () => setElapsed(Math.floor((Date.now() - start) / 1000));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);

  return (
    <section className="mx-auto max-w-md py-4">
      <PresetScene preset={preset} className="h-40 w-full rounded-xl border border-line" />
      <h2 className="mt-6 font-serif text-2xl font-semibold wrap-anywhere">
        {progress?.title ?? "Creating your world"}
      </h2>
      <p className="mt-2 text-sm font-medium text-ink" role="status" aria-live="polite">
        {activeLabel}
        <span className="font-normal text-muted"> · {formatCreationElapsed(elapsed)}</span>
      </p>
      <div aria-hidden className="mt-5 flex gap-1.5">
        {CREATION_STAGES.map(({ stage }, index) => (
          <span
            key={stage}
            className={`h-3 flex-1 ${index < current ? "bg-accent" : index === current ? "bg-accent/60 motion-safe:animate-pulse" : "bg-line"}`}
          />
        ))}
      </div>
      <ol className="mt-5 flex flex-col gap-3">
        {CREATION_STAGES.map(({ stage, label }, index) => (
          <li
            key={stage}
            aria-current={index === current ? "step" : undefined}
            className={`flex items-center gap-3 ${index === current ? "font-medium text-ink" : index < current ? "text-ink" : "text-muted"}`}
          >
            <span className="flex size-5 shrink-0 items-center justify-center">
              {index < current ? (
                <Check aria-label="Done" className="size-4 text-accent" />
              ) : (
                <span
                  className={`size-2 rounded-full ${index === current ? "bg-accent motion-safe:animate-pulse" : "bg-line"}`}
                />
              )}
            </span>
            {label}
          </li>
        ))}
      </ol>
      <p className="mt-6 text-sm leading-relaxed text-muted">
        {showLocalHint
          ? "On local AI this can take a few minutes. If you leave, creation keeps going, and the world appears in your library when it is ready."
          : "This can take a minute or two. If you leave, it keeps going, and the world appears in your library when it is ready."}
      </p>
    </section>
  );
}
