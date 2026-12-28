"use client";

import { BookUser, X } from "lucide-react";
import { useRef } from "react";
import type { DrawerData } from "@/contracts";

/**
 * Mount point for slice 4. It owns both the header button and the panel it
 * opens. After saving a change, call `router.refresh()` so the play view sees it.
 */
export function WorldDrawer({ data }: { data: DrawerData }) {
  const dialog = useRef<HTMLDialogElement>(null);

  return (
    <>
      <button
        type="button"
        aria-label="Open world details"
        onClick={() => dialog.current?.showModal()}
        className="-mr-2 flex size-11 shrink-0 items-center justify-center rounded-full text-muted hover:text-ink"
      >
        <BookUser aria-hidden className="size-5" />
      </button>
      <dialog
        ref={dialog}
        aria-label="World details"
        className="m-0 ml-auto h-dvh max-h-none w-[min(24rem,88vw)] max-w-none bg-surface pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)] text-ink backdrop:bg-black/50"
      >
        <div className="flex items-center justify-between gap-3 px-4 py-2">
          <h2 className="font-serif text-lg font-semibold">{data.player.name}</h2>
          <button
            type="button"
            aria-label="Close world details"
            onClick={() => dialog.current?.close()}
            className="-mr-2 flex size-11 items-center justify-center rounded-full text-muted hover:text-ink"
          >
            <X aria-hidden className="size-5" />
          </button>
        </div>
      </dialog>
    </>
  );
}
