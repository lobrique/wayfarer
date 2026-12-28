"use client";

import { useState, type ReactNode } from "react";
import type { PlayData } from "@/contracts";
import type { ModelUsageTier } from "@/contracts";
import { PlaySession } from "./play-session";

/**
 * Mount point for slice 6. It owns the whole play screen, including the shell's
 * footer for choices and freeform input. `backLink` and `drawer` go in the header.
 */
export function PlayView({
  data,
  backLink,
  drawer,
}: {
  data: PlayData;
  backLink: ReactNode;
  drawer: ReactNode;
}) {
  const [modelUsageTier, setModelUsageTier] = useState<ModelUsageTier>(
    data.settings.modelUsageTier,
  );
  const [deepScene, setDeepScene] = useState(false);
  const sessionKey = data.world.turnCount;

  return (
    <PlaySession
      key={sessionKey}
      data={data}
      backLink={backLink}
      drawer={drawer}
      modelUsageTier={modelUsageTier}
      onModelUsageTierChange={setModelUsageTier}
      deepScene={deepScene}
      onDeepSceneChange={setDeepScene}
    />
  );
}
