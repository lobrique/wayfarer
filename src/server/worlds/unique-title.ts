import "server-only";
import { and, eq, isNull, sql } from "drizzle-orm";
import type { WorldPreset } from "@/contracts";
import type { Db } from "@/db/client";
import { worlds } from "@/db/schema";
import type { SessionUserId } from "@/server/auth/gate";
import { ApiError } from "@/server/http/api-route";
import { generateWorldTitle } from "@/world-title/generate";
import { newWorldSeeds } from "./seeds";

const MAX_ATTEMPTS = 64;

async function titleIsTaken(userId: SessionUserId, title: string, db: Db): Promise<boolean> {
  const row = await db.query.worlds.findFirst({
    columns: { id: true },
    where: and(
      eq(worlds.userId, userId),
      isNull(worlds.deletedAt),
      sql`lower(${worlds.title}) = lower(${title})`,
    ),
  });
  return row !== undefined;
}

/** Fresh seeds and a generated title that is not already in this library. */
export async function uniqueGeneratedTitle(
  preset: WorldPreset,
  userId: SessionUserId,
  db: Db,
): Promise<{ title: string; titleSeed: number; bannerSeed: number }> {
  const { titleSeed: startSeed, bannerSeed } = newWorldSeeds();
  let titleSeed = startSeed;
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const title = generateWorldTitle(preset, titleSeed);
    if (!(await titleIsTaken(userId, title, db))) {
      return { title, titleSeed, bannerSeed };
    }
    titleSeed = (titleSeed + 1) >>> 0;
  }
  throw new ApiError("internal", "Could not pick a unique title. Try again.", true);
}
