import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export function BackLink() {
  return (
    <Link
      href="/"
      aria-label="Back to your worlds"
      className="-ml-2 flex size-11 shrink-0 items-center justify-center rounded-full text-muted hover:text-ink"
    >
      <ArrowLeft aria-hidden className="size-5" />
    </Link>
  );
}
