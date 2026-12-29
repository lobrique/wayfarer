"use client";

import { BookOpen, MapPin, Play, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import type { WorldSummary } from "@/contracts";
import { WorldBanner } from "./world-banner";
import { PlayerErrorAlert } from "@/features/player-error-alert";
import { DeleteWorldDialog } from "./delete-world-dialog";
import { DeleteWorldError, requestDeleteWorld } from "./delete-world";

function turnsLabel(turnCount: number): string {
  if (turnCount === 0) return "Just begun";
  return turnCount === 1 ? "1 turn" : `${turnCount} turns`;
}

export function LibraryWorldCard({ world }: { world: WorldSummary }) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<DeleteWorldError | null>(null);

  const action = world.ending ? "Read" : "Resume";
  const ActionIcon = world.ending ? BookOpen : Play;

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
    <li className="relative flex flex-col overflow-hidden rounded-xl border border-line bg-surface hover:border-accent">
      <WorldBanner preset={world.preset} bannerSeed={world.bannerSeed} className="h-20 w-full" />
      <button
        type="button"
        disabled={busy}
        onClick={confirmDelete}
        aria-label={`Delete ${world.title}`}
        className="absolute end-2 top-2 z-20 inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-line bg-surface/90 text-muted backdrop-blur-sm hover:border-danger hover:text-danger disabled:opacity-50"
      >
        <Trash2 aria-hidden className="size-4" />
      </button>
      <div className="flex flex-1 flex-col p-4">
        <div className="flex flex-wrap gap-2 text-xs font-medium">
          <span className="rounded-full border border-line px-2.5 py-1 text-muted">
            {world.genre}
          </span>
          {world.ending && (
            <span className="rounded-full border border-danger px-2.5 py-1 text-danger">Ended</span>
          )}
        </div>
        <h2 className="mt-3 pe-10 font-serif text-xl leading-snug font-medium wrap-anywhere">
          {world.title}
        </h2>
        <p className="mt-1.5 flex gap-1.5 text-sm text-muted">
          <MapPin aria-hidden className="mt-0.5 size-4 shrink-0" />
          <span className="min-w-0 wrap-anywhere">
            {world.currentLocation} · {world.currentTimeLabel}
          </span>
        </p>
        {error ? (
          <div className="mt-3">
            <PlayerErrorAlert
              error={{ code: error.code ?? "internal", message: error.message, retryable: true }}
            />
          </div>
        ) : null}
        <div className="mt-auto flex items-center justify-between gap-3 pt-4">
          <span className="text-sm text-muted">{turnsLabel(world.turnCount)}</span>
          <Link
            href={`/worlds/${world.id}`}
            aria-label={`${action} ${world.title}`}
            className="relative z-10 btn-primary after:absolute after:inset-0"
          >
            <ActionIcon aria-hidden className="size-4" />
            {action}
          </Link>
        </div>
      </div>
      <DeleteWorldDialog
        ref={dialogRef}
        title={world.title}
        onKeep={() => {}}
        onDelete={deleteWorld}
      />
    </li>
  );
}
