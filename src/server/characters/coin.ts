import "server-only";

/** Clamps coin balance after a delta. */
export function applyCoinDelta(
  balance: number,
  delta: number,
): { balance: number; applied: number } {
  const next = Math.max(0, balance + delta);
  return { balance: next, applied: next - balance };
}
