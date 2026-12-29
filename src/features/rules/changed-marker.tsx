/** Accent dot when a rule differs from the world preset's defaults. */
export function ChangedMarker({ changed }: { changed: boolean }) {
  if (!changed) return null;
  return (
    <>
      <span
        aria-hidden
        className="ml-1.5 inline-block size-2 rounded-full bg-accent align-middle"
      />
      <span className="sr-only"> (changed from preset)</span>
    </>
  );
}
