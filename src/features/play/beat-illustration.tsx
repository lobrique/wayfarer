"use client";

import type { IllustrationJob, WorldSummary } from "@/contracts";
import { WorldBanner } from "@/features/library/world-banner";

/** Fixed portrait slot for beat art; pixel banner fills the box until a URL is ready. */
export function BeatIllustration({
  world,
  job,
  className,
}: {
  world: Pick<WorldSummary, "preset" | "bannerSeed">;
  job: IllustrationJob | null;
  className?: string;
}) {
  const showImage = job?.status === "ready" && job.assetUrl;
  return (
    <div
      data-testid="beat-illustration-slot"
      className={`relative aspect-[4/5] max-h-[min(52dvh,28rem)] w-full overflow-hidden rounded-lg border border-line bg-canvas ${className ?? ""}`}
    >
      {showImage ? (
        // eslint-disable-next-line @next/next/no-img-element -- user-hosted illustration URLs from our API
        <img
          src={job.assetUrl!}
          alt=""
          className="absolute inset-0 size-full object-cover"
          decoding="async"
        />
      ) : (
        <WorldBanner preset={world.preset} bannerSeed={world.bannerSeed} className="size-full" />
      )}
    </div>
  );
}
