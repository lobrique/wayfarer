import { useEffect, useRef, type RefObject } from "react";

export function namesMatch(rowName: string, highlight: string | undefined): boolean {
  if (!highlight) return false;
  return rowName.trim().toLowerCase() === highlight.trim().toLowerCase();
}

/** Scrolls the highlighted list item into view when the drawer opens from a pill. */
export function useScrollToHighlight(
  highlight: string | undefined,
  itemCount: number,
): RefObject<HTMLUListElement | null> {
  const listRef = useRef<HTMLUListElement>(null);
  useEffect(() => {
    if (!highlight) return;
    const row = listRef.current?.querySelector<HTMLElement>('[data-highlight="true"]');
    row?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [highlight, itemCount]);
  return listRef;
}
