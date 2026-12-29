import { Plus } from "lucide-react";
import Link from "next/link";
import type { LibraryData } from "@/contracts";
import { PresetScene } from "@/features/creator/preset-scene";
import { LibraryWorldCard } from "./library-world-card";

export function Library({ data }: { data: LibraryData }) {
  const isEmpty = data.worlds.length === 0;

  return (
    <div>
      <LibraryHeading isEmpty={isEmpty} />
      {isEmpty ? (
        <EmptyLibrary />
      ) : (
        <ul className="mt-5 flex flex-col gap-4">
          {data.worlds.map((world) => (
            <LibraryWorldCard key={world.id} world={world} />
          ))}
        </ul>
      )}
    </div>
  );
}

function LibraryHeading({ isEmpty }: { isEmpty: boolean }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <h1 className="font-serif text-2xl font-semibold">Your worlds</h1>
        {isEmpty ? null : <p className="mt-1 text-sm text-muted">Recently played</p>}
      </div>
      <Link href="/worlds/new" className="btn-primary min-h-11 shrink-0 px-4">
        <Plus aria-hidden className="size-4" />
        New World
      </Link>
    </div>
  );
}

function EmptyLibrary() {
  return (
    <section className="mt-8 overflow-hidden rounded-2xl border border-line bg-surface">
      <PresetScene preset="low_magic_frontier" className="h-40 w-full" />
      <div className="p-5 text-center">
        <h2 className="font-serif text-xl font-medium">No worlds yet</h2>
        <p className="mx-auto mt-2 max-w-sm leading-relaxed text-muted">
          Pick a preset, name your character, and choose how hard the world pushes back. Everything
          you create stays here, sorted by when you last played.
        </p>
        <Link
          href="/worlds/new"
          className="mt-6 btn-primary inline-flex min-h-12 w-full items-center justify-center gap-2"
        >
          <Plus aria-hidden className="size-4" />
          Create your first world
        </Link>
      </div>
    </section>
  );
}
