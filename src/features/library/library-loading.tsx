export function LibraryLoading() {
  return (
    <div role="status">
      <h1 className="font-serif text-2xl font-semibold">Your worlds</h1>
      <span className="sr-only">Loading your worlds</span>
      <div aria-hidden className="mt-6 grid gap-4 sm:grid-cols-2">
        {[0, 1, 2].map((index) => (
          <div
            key={index}
            className="h-52 rounded-xl border border-line bg-surface motion-safe:animate-pulse"
          />
        ))}
      </div>
    </div>
  );
}
