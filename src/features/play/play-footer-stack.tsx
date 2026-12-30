import type { ReactNode } from "react";

/** Portrait play: choices sit closest to the thumb; collapse control stays at the top. */
export function PlayFooterStack({ children }: { children: ReactNode }) {
  return <div className="flex flex-col gap-3 portrait-play:flex-col-reverse">{children}</div>;
}
