"use client";

import { X } from "lucide-react";

export function RecapCard({ text, onDismiss }: { text: string; onDismiss: () => void }) {
  return (
    <section
      aria-labelledby="play-recap-title"
      data-testid="play-recap-card"
      className="rounded-xl border border-line bg-surface p-4 shadow-sm"
    >
      <div className="relative">
        <button
          type="button"
          onClick={onDismiss}
          className="absolute end-0 top-0 inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-line bg-canvas"
          aria-label="Dismiss recap"
        >
          <X className="size-4" aria-hidden />
        </button>
        <h2 id="play-recap-title" className="pe-12 font-serif text-lg font-medium">
          While you were away
        </h2>
        <p className="mt-3 font-serif text-base leading-relaxed">{text}</p>
        <button type="button" onClick={onDismiss} className="mt-4 btn-primary w-full">
          Continue reading
        </button>
      </div>
    </section>
  );
}

export function recapCardStorageKey(worldId: string): string {
  return `wayfarer-play-recap-dismissed:${worldId}`;
}

export function readRecapCardDismissed(worldId: string): boolean {
  if (typeof sessionStorage === "undefined") return false;
  return sessionStorage.getItem(recapCardStorageKey(worldId)) === "1";
}

export function persistRecapCardDismissed(worldId: string): void {
  sessionStorage.setItem(recapCardStorageKey(worldId), "1");
}
