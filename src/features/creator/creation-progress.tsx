import { Check } from "lucide-react";
import type { CreateWorldStage, WorldPreset } from "@/contracts";
import type { CreationProgress } from "./create-world";
import { PresetScene } from "./preset-scene";

const STAGES: { stage: CreateWorldStage; label: string }[] = [
  { stage: "world", label: "Shaping the world and its people" },
  { stage: "opening", label: "Writing your opening scene" },
  { stage: "choices", label: "Setting out your first choices" },
  { stage: "saving", label: "Saving your world" },
];

export function CreationProgressView({
  preset,
  progress,
}: {
  preset: WorldPreset;
  progress: CreationProgress | null;
}) {
  const current = Math.max(
    0,
    STAGES.findIndex(({ stage }) => stage === progress?.stage),
  );

  return (
    <section className="mx-auto max-w-md py-4">
      <PresetScene preset={preset} className="h-40 w-full rounded-xl border border-line" />
      <h2 className="mt-6 font-serif text-2xl font-semibold wrap-anywhere">
        {progress?.title ?? "Creating your world"}
      </h2>
      <p role="status" className="sr-only">
        {STAGES[current]!.label}
      </p>
      <div aria-hidden className="mt-5 flex gap-1.5">
        {STAGES.map(({ stage }, index) => (
          <span
            key={stage}
            className={`h-3 flex-1 ${index < current ? "bg-accent" : index === current ? "bg-accent/60 motion-safe:animate-pulse" : "bg-line"}`}
          />
        ))}
      </div>
      <ol className="mt-5 flex flex-col gap-3">
        {STAGES.map(({ stage, label }, index) => (
          <li
            key={stage}
            aria-current={index === current ? "step" : undefined}
            className={`flex items-center gap-3 ${index === current ? "font-medium" : "text-muted"}`}
          >
            <span className="flex size-5 items-center justify-center">
              {index < current ? (
                <Check aria-label="Done" className="size-4 text-accent" />
              ) : (
                <span className={`size-2 ${index === current ? "bg-accent" : "bg-line"}`} />
              )}
            </span>
            {label}
          </li>
        ))}
      </ol>
      <p className="mt-6 text-sm leading-relaxed text-muted">
        This can take a minute or two. If you leave, it keeps going, and the world appears in your
        library when it is ready.
      </p>
    </section>
  );
}
