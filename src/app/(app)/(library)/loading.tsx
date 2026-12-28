import { AppShell } from "@/components/app-shell";
import { LibraryLoading } from "@/features/library/library-loading";

export default function Loading() {
  return (
    <AppShell
      header={<span className="font-serif text-xl font-semibold tracking-tight">Wayfarer</span>}
    >
      <LibraryLoading />
    </AppShell>
  );
}
