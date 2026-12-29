import "server-only";

const PLACEHOLDER_ENDING_REASONS = new Set([
  "",
  "-",
  "n/a",
  "na",
  "none",
  "null",
]);

/** Returns a real ending reason, or null when the model sent a placeholder. */
export function normalizeEndingReason(reason: string): string | null {
  const trimmed = reason.trim();
  if (trimmed.length < 3) return null;
  if (PLACEHOLDER_ENDING_REASONS.has(trimmed.toLowerCase())) return null;
  return trimmed;
}

/** Strips placeholder endings so the world does not end. */
export function normalizeStateDiffEnding(
  ending: { reason: string } | null | undefined,
): { reason: string } | null {
  if (!ending) return null;
  const reason = normalizeEndingReason(ending.reason);
  return reason ? { reason } : null;
}