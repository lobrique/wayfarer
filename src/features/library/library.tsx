import { Plus } from "lucide-react";
import Link from "next/link";
import type { LibraryData } from "@/contracts";

/** Mount point for slice 3, which turns this plain list into world cards. */
export function Library({ data }: { data: LibraryData }) {
  return (
    <>
      <div className="flex items-center justify-between gap-4">
        <h1 className="font-serif text-2xl font-semibold">Your worlds</h1>
        <Link href="/worlds/new" className="btn-primary">
          <Plus aria-hidden className="size-4" />
          New World
        </Link>
      </div>
      {data.worlds.length === 0 ? (
        <p className="mt-8 text-muted">No worlds yet. Create one to start a story.</p>
      ) : (
        <ul className="mt-6 divide-y divide-line border-y border-line">
          {data.worlds.map((world) => (
            <li key={world.id}>
              <Link href={`/worlds/${world.id}`} className="block py-4">
                <span className="font-serif text-lg font-medium">{world.title}</span>
                <span className="mt-1 block text-sm text-muted">
                  {world.currentLocation}, {world.currentTimeLabel}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
