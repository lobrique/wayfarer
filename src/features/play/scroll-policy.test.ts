import { describe, expect, it } from "vitest";
import {
  isPinnedToBottom,
  scrollContainerToBottom,
  scrollTopAfterPrepend,
  SCROLL_PIN_THRESHOLD_PX,
} from "./scroll-policy";

describe("isPinnedToBottom", () => {
  function container(scrollHeight: number, scrollTop: number, clientHeight: number): HTMLElement {
    return { scrollHeight, scrollTop, clientHeight } as HTMLElement;
  }

  it("is pinned when flush with the bottom within threshold", () => {
    expect(isPinnedToBottom(container(1000, 920, 80), 80)).toBe(true);
    expect(isPinnedToBottom(container(1000, 900, 80), 80)).toBe(true);
  });

  it("is not pinned when scrolled up beyond threshold", () => {
    expect(isPinnedToBottom(container(1000, 0, 80), SCROLL_PIN_THRESHOLD_PX)).toBe(false);
    expect(isPinnedToBottom(container(1000, 800, 80), 80)).toBe(false);
  });

  it("is pinned when content fits entirely in the viewport", () => {
    expect(isPinnedToBottom(container(400, 0, 500), SCROLL_PIN_THRESHOLD_PX)).toBe(true);
  });
});

describe("scrollTopAfterPrepend", () => {
  it("shifts scrollTop by the height added above", () => {
    expect(scrollTopAfterPrepend(2000, 500, 2800)).toBe(1300);
    expect(scrollTopAfterPrepend(1000, 0, 1500)).toBe(500);
  });
});

describe("scrollContainerToBottom", () => {
  it("sets scrollTop to scrollHeight", () => {
    const el = { scrollHeight: 2400, scrollTop: 0 } as HTMLElement;
    scrollContainerToBottom(el);
    expect(el.scrollTop).toBe(2400);
  });
});
