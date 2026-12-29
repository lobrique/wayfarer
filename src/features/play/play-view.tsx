"use client";

import { useState, type ReactNode } from "react";
import type { Npc, PlayData } from "@/contracts";
import type { ModelUsageStop } from "@/contracts";
import { PlaySession } from "./play-session";

/**
 * Mount point for slice 6. It owns the whole play screen, including the shell's
 * footer for choices and freeform input. `backLink` and `drawer` go in the header.
 */
export function PlayView({
  data,
  npcs,
  backLink,
  drawer,
}: {
  data: PlayData;
  npcs: Npc[];
  backLink: ReactNode;
  drawer: ReactNode;
}) {
  const [modelUsageStop, setModelUsageStop] = useState<ModelUsageStop>(
    data.settings.modelUsageStop,
  );
  const [deepScene, setDeepScene] = useState(false);

  return (
    <PlaySession
      key={data.world.id}
      data={data}
      npcs={npcs}
      backLink={backLink}
      drawer={drawer}
      modelUsageStop={modelUsageStop}
      onModelUsageStopChange={setModelUsageStop}
      deepScene={deepScene}
      onDeepSceneChange={setDeepScene}
    />
  );
}
