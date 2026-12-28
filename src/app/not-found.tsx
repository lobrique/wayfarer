import Link from "next/link";
import { AppShell } from "@/components/app-shell";
import { BackLink } from "@/components/back-link";

export default function NotFound() {
  return (
    <AppShell header={<BackLink />}>
      <h1 className="font-serif text-2xl font-semibold">Nothing here</h1>
      <p className="mt-2 text-muted">The world may have been deleted, or the link may be wrong.</p>
      <Link href="/" className="mt-6 btn-primary">
        Back to your worlds
      </Link>
    </AppShell>
  );
}
