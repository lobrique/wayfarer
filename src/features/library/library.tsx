import { Plus } from "lucide-react";
import Link from "next/link";
import type { LibraryData } from "@/contracts";
import { PresetScene } from "@/features/creator/preset-scene";
import { LibraryWorldCard } from "./library-world-card";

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
            <LibraryWorldCard key={world.id} world={world} />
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
