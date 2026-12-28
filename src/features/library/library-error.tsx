"use client";

import { RotateCw } from "lucide-react";
import { useTransition } from "react";

export function LibraryError({ onRetry }: { onRetry: () => void }) {
  const [isRetrying, startTransition] = useTransition();

  return (
    <div role="alert" className="py-12 text-center">
      <h1 className="font-serif text-2xl font-semibold">Your worlds could not be loaded</h1>
      <p className="mx-auto mt-3 max-w-sm leading-relaxed text-muted">
        They are still saved. Check your connection, then try again.
      </p>
      <button
        type="button"
        disabled={isRetrying}
        onClick={() => startTransition(onRetry)}
        className="mt-6 btn-primary"
      >
        <RotateCw aria-hidden className="size-4" />
        {isRetrying ? "Trying again" : "Try again"}
      </button>
    </div>
  );
}
