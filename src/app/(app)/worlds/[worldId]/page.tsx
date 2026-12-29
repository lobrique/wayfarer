import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { z } from "zod";
import { BackLink } from "@/components/back-link";
import { WorldDrawer } from "@/features/drawer/world-drawer";
import { PlayView } from "@/features/play/play-view";
import { requireSession } from "@/server/auth/require-session";
import { loadDrawerData, loadPlayData } from "@/server/world-data/load";

const isWorldId = (value: string) => z.uuid().safeParse(value).success;

// Cached per request because the title and the page both need it.
const getPlayData = cache(async (worldId: string) => {
  const session = await requireSession();
  return isWorldId(worldId) ? loadPlayData(worldId, session.userId) : null;
});

type Props = PageProps<"/worlds/[worldId]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const play = await getPlayData((await params).worldId);
  return { title: play?.world.title ?? "Nothing here" };
}

export default async function PlayPage({ params }: Props) {
  const session = await requireSession();
  const { worldId } = await params;
  if (!isWorldId(worldId)) notFound();
  const [play, drawer] = await Promise.all([
    getPlayData(worldId),
    loadDrawerData(worldId, session.userId),
  ]);
  if (!play || !drawer) notFound();

  return (
    <PlayView
      data={play}
      npcs={drawer.npcs}
      backLink={<BackLink />}
      drawer={<WorldDrawer data={drawer} />}
    />
  );
}
