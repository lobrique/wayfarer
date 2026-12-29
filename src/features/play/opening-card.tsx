"use client";

import { X } from "lucide-react";
import type { WorldSummary } from "@/contracts";
import { storyModeCardLabel } from "@/features/creator/story-mode-step";
import { WorldBanner } from "@/features/library/world-banner";

function teaserLine(world: WorldSummary): string {
  if (world.lastTeaser.trim()) return world.lastTeaser;
  return "Your story begins here. Read the scene, then pick a choice or write your own action.";
}

export function OpeningCard({ world, onDismiss }: { world: WorldSummary; onDismiss: () => void }) {
  return (
    <section
      aria-labelledby="opening-card-title"
      data-testid="play-opening-card"
      className="overflow-hidden rounded-xl border border-line bg-surface shadow-sm"
    >
      <WorldBanner preset={world.preset} bannerSeed={world.bannerSeed} className="h-20 w-full" />
      <div className="relative p-4">
        <button
          type="button"
          onClick={onDismiss}
          className="absolute end-3 top-3 inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-line bg-canvas"
          aria-label="Dismiss opening overview"
        >
          <X className="size-4" aria-hidden />
        </button>
        <div className="flex flex-wrap gap-2 pe-12 text-xs font-medium">
          <span className="rounded-full border border-line px-2.5 py-1 text-muted">
            {world.genre}
          </span>
          <span className="rounded-full border border-line px-2.5 py-1 text-muted">
            {storyModeCardLabel(world.storyMode)}
          </span>
        </div>
        <h2 id="opening-card-title" className="mt-3 font-serif text-xl leading-snug font-medium">
          {world.title}
        </h2>
        <p className="mt-2 text-sm text-muted">
          {world.currentLocation}
          <span aria-hidden> · </span>
          {world.currentTimeLabel}
        </p>
        <p className="mt-3 text-sm leading-relaxed text-muted portrait-play:text-[0.9375rem] portrait-play:leading-[1.6]">
          {teaserLine(world)}
        </p>
        <button type="button" onClick={onDismiss} className="mt-4 btn-primary w-full">
          Start reading
        </button>
      </div>
    </section>
  );
}

export function openingCardStorageKey(worldId: string): string {
  return `wayfarer-play-opening-dismissed:${worldId}`;
}

export function readOpeningCardDismissed(worldId: string): boolean {
  if (typeof sessionStorage === "undefined") return false;
  return sessionStorage.getItem(openingCardStorageKey(worldId)) === "1";
}

export function persistOpeningCardDismissed(worldId: string): void {
  sessionStorage.setItem(openingCardStorageKey(worldId), "1");
}
