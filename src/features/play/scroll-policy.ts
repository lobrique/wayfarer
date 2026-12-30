/** Distance from the scroll bottom treated as "following" live narration. */
export const SCROLL_PIN_THRESHOLD_PX = 80;

export function isPinnedToBottom(
  container: HTMLElement,
  thresholdPx = SCROLL_PIN_THRESHOLD_PX,
): boolean {
  const distanceFromBottom = container.scrollHeight - container.scrollTop - container.clientHeight;
  return distanceFromBottom <= thresholdPx;
}

/** Restore viewport after prepending content above the current scroll position. */
export function scrollTopAfterPrepend(
  previousScrollHeight: number,
  previousScrollTop: number,
  newScrollHeight: number,
): number {
  return previousScrollTop + (newScrollHeight - previousScrollHeight);
}

/** Jump to the latest content without animation (resume, choice select). */
export function scrollContainerToBottom(container: HTMLElement): void {
  container.scrollTop = container.scrollHeight;
}
