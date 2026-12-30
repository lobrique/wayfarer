"use client";

import { useState } from "react";
import type { ApiErrorBody } from "@/contracts";
import { describePlayerError } from "@/features/player-error-copy";

/** Player-facing API error: plain headline, what to try, optional technical details. */
export function PlayerErrorAlert({ error }: { error: ApiErrorBody }) {
  const [showDetails, setShowDetails] = useState(false);
  const { headline, tryThis, details } = describePlayerError(error);

  return (
    <div role="alert" className="text-sm leading-relaxed">
      <p className="font-medium text-danger">{headline}</p>
      <p className="mt-1 text-ink">{tryThis}</p>
      <button
        type="button"
        className="mt-2 min-h-11 text-muted underline decoration-line underline-offset-2 hover:text-ink"
        aria-expanded={showDetails}
        onClick={() => setShowDetails((open) => !open)}
      >
        {showDetails ? "Hide details" : "Details"}
      </button>
      {showDetails ? (
        <pre className="mt-2 rounded-lg border border-line bg-accent/30 p-2 text-xs whitespace-pre-wrap text-muted">
          {details}
        </pre>
      ) : null}
    </div>
  );
}
