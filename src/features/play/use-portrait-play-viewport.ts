"use client";

import { useSyncExternalStore } from "react";
import { isPortraitPlayViewport } from "./scroll-policy";

function subscribePortraitPlayViewport(onStoreChange: () => void): () => void {
  const mq = window.matchMedia("(max-width: 480px) and (orientation: portrait)");
  mq.addEventListener("change", onStoreChange);
  return () => mq.removeEventListener("change", onStoreChange);
}

/** Client snapshot for portrait play layout (matches `portrait-play` Tailwind variant). */
export function usePortraitPlayViewport(): boolean {
  return useSyncExternalStore(
    subscribePortraitPlayViewport,
    isPortraitPlayViewport,
    () => false,
  );
}