"use client";

import { ChevronRight, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import type { LibraryWorldSummary } from "@/contracts";
import { formatRelativeTime } from "@/lib/format-relative-time";
import { WorldBanner } from "./world-banner";
import { PlayerErrorAlert } from "@/features/player-error-alert";
import { DeleteWorldDialog } from "./delete-world-dialog";
import { DeleteWorldError, requestDeleteWorld } from "./delete-world";

function teaserLine(world: LibraryWorldSummary): string {
  if (world.lastTeaser.trim()) return world.lastTeaser;
  if (world.turnCount === 0) return "Your story begins at the first scene.";
  return "Pick up where you left off.";
}

export function LibraryWorldCard({ world }: { world: LibraryWorldSummary }) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<DeleteWorldError | null>(null);

  const action = world.ending ? "Read" : "Resume";
  const playedLabel = useMemo(
    () => formatRelativeTime(new Date(world.lastPlayedAt)),
    [world.lastPlayedAt],
  );

  const confirmDelete = () => {
    setError(null);
    dialogRef.current?.showModal();
  };

  const deleteWorld = async () => {
    setBusy(true);
    setError(null);
    try {
      await requestDeleteWorld(world.id);
      router.refresh();
    } catch (caught) {
      setError(
        caught instanceof DeleteWorldError
          ? caught
          : new DeleteWorldError("Something went wrong. Try again.", "internal"),
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <li className="relative">
      <Link
        href={`/worlds/${world.id}`}
        aria-label={`${action} ${world.title}`}
        className="group flex min-h-44 flex-col overflow-hidden rounded-xl border border-line bg-surface hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <WorldBanner preset={world.preset} bannerSeed={world.bannerSeed} className="h-20 w-full" />
        <div className="flex flex-1 flex-col p-4">
          <div className="flex flex-wrap gap-2 text-xs font-medium">
            <span className="rounded-full border border-line px-2.5 py-1 text-muted">
              {world.genre}
            </span>
            {world.ending ? (
              <span className="rounded-full border border-danger px-2.5 py-1 text-danger">
                Ended
              </span>
            ) : null}
          </div>
          <h2 className="mt-3 pe-10 font-serif text-xl leading-snug font-medium wrap-anywhere">
            {world.title}
          </h2>
          {world.characterName ? (
            <p className="mt-1 text-sm text-muted">as {world.characterName}</p>
          ) : null}
          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted">
            {teaserLine(world)}
          </p>
          <div className="mt-auto flex items-center justify-between gap-3 pt-4 text-sm text-muted">
            <span>{playedLabel}</span>
            <span className="text-foreground inline-flex items-center gap-1 font-medium group-hover:text-accent">
              {action}
              <ChevronRight aria-hidden className="size-4" />
            </span>
          </div>
        </div>
      </Link>
      <button
        type="button"
        disabled={busy}
        onClick={confirmDelete}
        aria-label={`Delete ${world.title}`}
        className="absolute end-2 top-2 z-20 inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-line bg-surface/90 text-muted backdrop-blur-sm hover:border-danger hover:text-danger disabled:opacity-50"
      >
        <Trash2 aria-hidden className="size-4" />
      </button>
      {error ? (
        <div className="absolute inset-x-4 bottom-4 z-20">
          <PlayerErrorAlert
            error={{ code: error.code ?? "internal", message: error.message, retryable: true }}
          />
        </div>
      ) : null}
      <DeleteWorldDialog
        ref={dialogRef}
        title={world.title}
        onKeep={() => {}}
        onDelete={deleteWorld}
      />
    </li>
  );
}
