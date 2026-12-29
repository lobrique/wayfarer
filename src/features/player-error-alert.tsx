"use client";

import type { ApiErrorBody } from "@/contracts";

const GENERIC_MESSAGES = new Set([
  "Something went wrong. Try again.",
  "The storyteller could not answer. Try again.",
]);

/** Player-facing API error. In development, always shows `code` for faster local debugging. */
export function PlayerErrorAlert({ error }: { error: ApiErrorBody }) {
  const showCode =
    process.env.NODE_ENV !== "production" || GENERIC_MESSAGES.has(error.message);
  return (
    <p role="alert" className="text-sm leading-relaxed text-danger">
      {error.message}
      {showCode ? <span className="text-muted"> ({error.code})</span> : null}
    </p>
  );
}