"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import { useEffect, useMemo, useRef, useState } from "react";
import type { LibraryWorldSummary } from "@/contracts";
import { formatRelativeTime } from "@/lib/format-relative-time";
import { WorldBanner } from "./world-banner";
import { PlayerErrorAlert } from "@/features/player-error-alert";
import { DeleteWorldDialog } from "./delete-world-dialog";
import { LibraryCardMenu } from "./library-card-menu";
import { RenameWorldDialog } from "./rename-world-dialog";
import {
  requestDeleteWorld,
  requestDuplicateWorld,
  requestRenameWorld,
  WorldActionError,
} from "./world-actions";

function teaserLine(world: LibraryWorldSummary): string {
  if (world.lastTeaser.trim()) return world.lastTeaser;
  if (world.turnCount === 0) return "Your story begins at the first scene.";
  return "Pick up where you left off.";
}

export function LibraryWorldCard({ world }: { world: LibraryWorldSummary }) {
  const router = useRouter();
  const deleteDialogRef = useRef<HTMLDialogElement>(null);
  const renameDialogRef = useRef<HTMLDialogElement>(null);
  const [portalRoot, setPortalRoot] = useState<HTMLElement | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => setPortalRoot(document.body), []);
  const [error, setError] = useState<WorldActionError | null>(null);
  const [renameError, setRenameError] = useState<string | null>(null);

  const action = world.ending ? "Read" : "Resume";
  const playedLabel = useMemo(
    () => formatRelativeTime(new Date(world.lastPlayedAt)),
    [world.lastPlayedAt],
  );

  const clearError = () => setError(null);

  const runAction = async (task: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await task();
      router.refresh();
    } catch (caught) {
      setError(
        caught instanceof WorldActionError
          ? caught
          : new WorldActionError("Something went wrong. Try again.", "internal"),
      );
    } finally {
      setBusy(false);
    }
  };

  const openRename = () => {
    clearError();
    setRenameError(null);
    renameDialogRef.current?.showModal();
  };

  const openDelete = () => {
    clearError();
    deleteDialogRef.current?.showModal();
  };

  const duplicateWorld = () =>
    runAction(async () => {
      await requestDuplicateWorld(world.id);
    });

  const renameWorld = async (title: string) => {
    setBusy(true);
    setRenameError(null);
    setError(null);
    try {
      await requestRenameWorld(world.id, title);
      renameDialogRef.current?.close();
      router.refresh();
    } catch (caught) {
      const failure =
        caught instanceof WorldActionError
          ? caught
          : new WorldActionError("Something went wrong. Try again.", "internal");
      if (failure.code === "invalid_request") setRenameError(failure.message);
      else setError(failure);
    } finally {
      setBusy(false);
    }
  };

  const deleteWorld = () => runAction(() => requestDeleteWorld(world.id));

  const dialogs = (
    <>
      <RenameWorldDialog
        ref={renameDialogRef}
        initialTitle={world.title}
        busy={busy}
        error={renameError}
        onCancel={() => {
          setRenameError(null);
          clearError();
        }}
        onRename={renameWorld}
      />
      <DeleteWorldDialog
        ref={deleteDialogRef}
        title={world.title}
        onKeep={clearError}
        onDelete={deleteWorld}
      />
    </>
  );

  return (
    <>
      <li className="relative">
        <Link
          href={`/worlds/${world.id}`}
          aria-label={`${action} ${world.title}`}
          className="group flex min-h-44 flex-col overflow-hidden rounded-xl border border-line bg-surface hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <WorldBanner
            preset={world.preset}
            bannerSeed={world.bannerSeed}
            className="h-20 w-full"
          />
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
        <LibraryCardMenu
          worldTitle={world.title}
          disabled={busy}
          onRename={openRename}
          onDuplicate={duplicateWorld}
          onDelete={openDelete}
        />
        {error ? (
          <div className="absolute inset-x-4 bottom-4 z-20">
            <PlayerErrorAlert
              error={{ code: error.code ?? "internal", message: error.message, retryable: true }}
            />
          </div>
        ) : null}
      </li>
      {portalRoot ? createPortal(dialogs, portalRoot) : null}
    </>
  );
}
