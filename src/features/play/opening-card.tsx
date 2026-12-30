"use client";

import { X } from "lucide-react";
import type { IllustrationJob, LoveInterestMode, WorldSummary } from "@/contracts";
import { storyModeCardLabel } from "@/features/creator/story-mode-step";
import { BeatIllustration } from "./beat-illustration";
import { WorldBanner } from "@/features/library/world-banner";
import { openingRomanceCastHint } from "./opening-romance-hint";

function teaserLine(world: WorldSummary): string {
  if (world.lastTeaser.trim()) return world.lastTeaser;
  return "Your story begins here. Read the scene, then pick a choice or write your own action.";
}

function premiseLine(premise: string | null, setting: string | null): string | null {
  const p = premise?.trim() ?? "";
  const s = setting?.trim() ?? "";
  if (p && s && p !== s) return p;
  if (p) return p;
  if (s) return s;
  return null;
}

export function OpeningCard({
  world,
  protagonistName,
  protagonistGoal,
  openingPremise,
  openingSetting,
  loveInterestMode,
  loveInterestCount,
  illustrationsEnabled,
  illustrationJob,
  onDismiss,
}: {
  world: WorldSummary;
  protagonistName: string;
  protagonistGoal: string;
  openingPremise: string | null;
  openingSetting: string | null;
  loveInterestMode: LoveInterestMode;
  loveInterestCount: number;
  illustrationsEnabled: boolean;
  illustrationJob: IllustrationJob | null;
  onDismiss: () => void;
}) {
  const conflict = world.centralConflict.trim();
  const goal = protagonistGoal.trim();
  const hook = premiseLine(openingPremise, openingSetting);
  const romanceCast = openingRomanceCastHint(loveInterestMode, loveInterestCount);
  const settingBlurb =
    openingPremise?.trim() &&
    openingSetting?.trim() &&
    openingPremise.trim() !== openingSetting.trim()
      ? openingSetting.trim()
      : null;

  return (
    <section
      aria-labelledby="opening-card-title"
      data-testid="play-opening-card"
      className="overflow-hidden rounded-xl border border-line bg-surface shadow-sm"
    >
      {illustrationsEnabled ? (
        <BeatIllustration world={world} job={illustrationJob} className="rounded-none border-0" />
      ) : (
        <WorldBanner preset={world.preset} bannerSeed={world.bannerSeed} className="h-20 w-full" />
      )}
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
        {(conflict || goal || hook || settingBlurb || romanceCast) && (
          <dl className="mt-4 space-y-3 border-t border-line pt-4 text-sm portrait-play:space-y-2.5">
            {conflict && (
              <div>
                <dt className="text-xs font-medium tracking-wide text-muted uppercase">
                  Central conflict
                </dt>
                <dd className="mt-1 leading-relaxed text-muted portrait-play:text-[0.9375rem] portrait-play:leading-[1.6]">
                  {conflict}
                </dd>
              </div>
            )}
            <div>
              <dt className="text-xs font-medium tracking-wide text-muted uppercase">You</dt>
              <dd className="mt-1 leading-relaxed text-muted portrait-play:text-[0.9375rem] portrait-play:leading-[1.6]">
                <span className="text-ink">{protagonistName}</span>
                {goal && (
                  <>
                    <span aria-hidden> — </span>
                    {goal}
                  </>
                )}
              </dd>
            </div>
            {hook && (
              <div>
                <dt className="text-xs font-medium tracking-wide text-muted uppercase">Premise</dt>
                <dd className="mt-1 leading-relaxed text-muted portrait-play:text-[0.9375rem] portrait-play:leading-[1.6]">
                  {hook}
                </dd>
              </div>
            )}
            {settingBlurb && (
              <div>
                <dt className="text-xs font-medium tracking-wide text-muted uppercase">Setting</dt>
                <dd className="mt-1 leading-relaxed text-muted portrait-play:text-[0.9375rem] portrait-play:leading-[1.6]">
                  {settingBlurb}
                </dd>
              </div>
            )}
            {romanceCast && (
              <div data-testid="play-opening-romance-cast">
                <dt className="text-xs font-medium tracking-wide text-muted uppercase">
                  {romanceCast.label}
                </dt>
                <dd className="mt-1 leading-relaxed text-muted portrait-play:text-[0.9375rem] portrait-play:leading-[1.6]">
                  {romanceCast.detail}
                </dd>
              </div>
            )}
          </dl>
        )}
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
