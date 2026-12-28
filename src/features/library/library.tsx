import { BookOpen, MapPin, Play, Plus } from "lucide-react";
import Link from "next/link";
import type { LibraryData, WorldSummary } from "@/contracts";
import { PresetScene } from "@/features/creator/preset-scene";

export function Library({ data }: { data: LibraryData }) {
  const isEmpty = data.worlds.length === 0;

  return (
    <div className="pb-24 sm:pb-0">
      <div className="flex min-h-11 items-center justify-between gap-4">
        <h1 className="font-serif text-2xl font-semibold">Your worlds</h1>
        {/* Within reach of a thumb on a phone, beside the heading on larger screens. */}
        <Link
          href="/worlds/new"
          className="fixed inset-x-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-10 btn-primary min-h-12 shadow-lg sm:static sm:min-h-11 sm:shadow-none"
        >
          <Plus aria-hidden className="size-4" />
          New World
        </Link>
      </div>
      {isEmpty ? (
        <EmptyLibrary />
      ) : (
        <ul className="mt-6 grid gap-4 sm:grid-cols-2">
          {data.worlds.map((world) => (
            <WorldCard key={world.id} world={world} />
          ))}
        </ul>
      )}
    </div>
  );
}

function EmptyLibrary() {
  return (
    <div className="mt-6 overflow-hidden rounded-xl border border-line bg-surface">
      <PresetScene preset="low_magic_frontier" className="h-36 w-full" />
      <div className="p-5">
        <h2 className="font-serif text-xl font-medium">No worlds yet</h2>
        <p className="mt-2 leading-relaxed text-muted">
          Pick a kind of world, say who you are, and choose how hard it pushes back. Every world you
          make is kept here, right where you left it.
        </p>
      </div>
    </div>
  );
}

function turnsLabel(turnCount: number): string {
  if (turnCount === 0) return "Just begun";
  return turnCount === 1 ? "1 turn" : `${turnCount} turns`;
}

function WorldCard({ world }: { world: WorldSummary }) {
  const action = world.ending ? "Read" : "Resume";
  const ActionIcon = world.ending ? BookOpen : Play;

  return (
    <li className="relative flex flex-col overflow-hidden rounded-xl border border-line bg-surface hover:border-accent">
      <PresetScene preset={world.preset} className="h-20 w-full" />
      <div className="flex flex-1 flex-col p-4">
        <div className="flex flex-wrap gap-2 text-xs font-medium">
          <span className="rounded-full border border-line px-2.5 py-1 text-muted">
            {world.genre}
          </span>
          {world.ending && (
            <span className="rounded-full border border-danger px-2.5 py-1 text-danger">Ended</span>
          )}
        </div>
        <h2 className="mt-3 font-serif text-xl leading-snug font-medium wrap-anywhere">
          {world.title}
        </h2>
        <p className="mt-1.5 flex gap-1.5 text-sm text-muted">
          <MapPin aria-hidden className="mt-0.5 size-4 shrink-0" />
          <span className="min-w-0 wrap-anywhere">
            {world.currentLocation} · {world.currentTimeLabel}
          </span>
        </p>
        <div className="mt-auto flex items-center justify-between gap-3 pt-4">
          <span className="text-sm text-muted">{turnsLabel(world.turnCount)}</span>
          {/* Its hit area covers the whole card. */}
          <Link
            href={`/worlds/${world.id}`}
            aria-label={`${action} ${world.title}`}
            className="btn-primary after:absolute after:inset-0"
          >
            <ActionIcon aria-hidden className="size-4" />
            {action}
          </Link>
        </div>
      </div>
    </li>
  );
}
