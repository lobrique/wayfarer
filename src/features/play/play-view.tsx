import type { ReactNode } from "react";
import { AppShell } from "@/components/app-shell";
import type { PlayData } from "@/contracts";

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
  return (
    <AppShell
      header={
        <>
          {backLink}
          <h1 className="min-w-0 flex-1 truncate font-serif text-lg font-semibold">
            {data.world.title}
          </h1>
          {drawer}
        </>
      }
    >
      <div className="flex flex-col gap-8">
        {data.scenes.map((scene) => (
          <article
            key={scene.id}
            className="font-serif text-lg leading-relaxed whitespace-pre-line"
          >
            {scene.narrativeText}
          </article>
        ))}
      </div>
    </AppShell>
  );
}
