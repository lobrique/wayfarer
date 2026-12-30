"use client";

import { useEffect, useState } from "react";
import { apiPaths, illustrationJobSchema, type IllustrationJob } from "@/contracts";

const POLL_MS = 4_000;

export function useIllustrationJob(
  worldId: string,
  beatId: string | null,
  enabled: boolean,
): IllustrationJob | null {
  const [job, setJob] = useState<IllustrationJob | null>(null);
  const active = enabled && beatId !== null;

  useEffect(() => {
    if (!active) return;
    const beat = beatId!;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    async function load() {
      try {
        const response = await fetch(apiPaths.illustration(worldId, beat));
        if (response.status === 404) {
          if (!cancelled) setJob(null);
          return;
        }
        if (!response.ok) return;
        const next = illustrationJobSchema.parse(await response.json());
        if (!cancelled) setJob(next);
        if (!cancelled && (next.status === "pending" || next.status === "running")) {
          timer = setTimeout(() => void load(), POLL_MS);
        }
      } catch {
        if (!cancelled) setJob(null);
      }
    }

    void load();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [worldId, beatId, active]);

  return active ? job : null;
}
