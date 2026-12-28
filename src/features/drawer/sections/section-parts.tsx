import type { ReactNode } from "react";

export function SectionHeading({ children }: { children: ReactNode }) {
  return <h3 className="font-serif text-xl font-semibold">{children}</h3>;
}

export function EmptyNote({ children }: { children: ReactNode }) {
  return <p className="mt-3 text-muted">{children}</p>;
}

export function Tag({ children }: { children: ReactNode }) {
  return (
    <span className="shrink-0 rounded-full border border-line px-2.5 py-0.5 text-sm text-muted">
      {children}
    </span>
  );
}
