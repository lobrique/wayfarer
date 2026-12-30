import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export function BackLink({ href = "/" }: { href?: string }) {
  return (
    <Link
      href={href}
      aria-label={href === "/" ? "Back to your worlds" : "Back"}
      className="-ml-2 flex size-11 shrink-0 touch-manipulation items-center justify-center rounded-full text-muted hover:text-ink"
    >
      <ArrowLeft aria-hidden className="size-5" />
    </Link>
  );
}
