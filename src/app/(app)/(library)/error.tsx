"use client";

import { AppShell } from "@/components/app-shell";
import { LibraryError } from "@/features/library/library-error";

export default function LibraryErrorPage({ retry }: { error: unknown; retry: () => void }) {
  return (
    <AppShell
      header={<span className="font-serif text-xl font-semibold tracking-tight">Wayfarer</span>}
    >
      <LibraryError onRetry={retry} />
    </AppShell>
  );
}
