import "server-only";
import { and, eq } from "drizzle-orm";
import { RECAP_STALE_MS } from "@/contracts";
import type { Db } from "@/db/client";
import { scenes, worlds, type RecapCache, type WorldRow } from "@/db/schema";
import type { SessionUserId } from "@/server/auth/gate";
import { FAKE_MODEL_ID } from "@/server/model/fake";
import { getModelProvider } from "@/server/model";
import { recordModelUsage } from "@/server/model/usage-budget";

const SAVER_ROUTING = { usageStop: "saver" as const };

export function isStalePlayReopen(
  lastOpenedAt: Date | null,
  turnCount: number,
  now: Date = new Date(),
): boolean {
  if (turnCount <= 0 || lastOpenedAt === null) return false;
  return now.getTime() - lastOpenedAt.getTime() >= RECAP_STALE_MS;
}

export function recapCacheValid(cache: RecapCache | null, turnCount: number): cache is RecapCache {
  return cache !== null && cache.turnCount === turnCount && cache.text.trim().length > 0;
}

export function playRecapPrompt(
  world: Pick<WorldRow, "title" | "currentLocation" | "currentTimeLabel">,
  rollingSummary: string,
  latestNarrative: string,
): { system: string; user: string } {
  return {
    system: `Write a short recap for a player returning to Wayfarer, a second-person interactive story.
Second person, past tense. Remind them where they are and what they were doing. No hidden secrets, no spoilers ahead.
Two to four sentences, under 500 characters. Plain prose only.`,
    user: `Story: ${world.title}
Place: ${world.currentLocation}
Time: ${world.currentTimeLabel}

Story so far (player-visible summary):
${rollingSummary.trim() || "The journey has only just begun."}

Latest scene:
${latestNarrative.trim().slice(0, 2_500)}

Write the recap only.`,
  };
}

function fakeRecapText(
  world: Pick<WorldRow, "currentLocation">,
  rollingSummary: string,
  latestNarrative: string,
): string {
  const hook =
    rollingSummary.trim() ||
    latestNarrative
      .trim()
      .split("\n")
      .find((line) => line.trim())
      ?.trim() ||
    "You pick up where you left off.";
  return `You are back in ${world.currentLocation}. ${hook}`.slice(0, 500);
}

async function generatePlayRecap(
  world: Pick<
    WorldRow,
    "title" | "currentLocation" | "currentTimeLabel" | "turnCount" | "rollingSummary"
  >,
  rollingSummary: string,
  latestNarrative: string,
  userId: SessionUserId,
  db: Db,
): Promise<string> {
  const provider = getModelProvider();
  const prompt = playRecapPrompt(world, rollingSummary, latestNarrative);
  const narrationPeek = latestNarrative.trim() || rollingSummary;
  try {
    const result = await provider.generateText({
      task: "play_recap",
      routing: SAVER_ROUTING,
      system: prompt.system,
      messages: [{ role: "user", content: prompt.user }],
    });
    if (result.modelId !== FAKE_MODEL_ID) {
      await recordModelUsage(userId, "play_recap", SAVER_ROUTING, db);
    }
    const text = result.text.trim();
    if (text) return text.slice(0, 2000);
  } catch {
    // Fall back to the rolling summary or a trimmed scene line.
  }
  return fakeRecapText(world, rollingSummary, narrationPeek);
}

async function latestSceneNarrative(db: Db, worldId: string, turnCount: number): Promise<string> {
  if (turnCount <= 0) return "";
  const row = await db.query.scenes.findFirst({
    columns: { narrativeText: true },
    where: and(eq(scenes.worldId, worldId), eq(scenes.turnNumber, turnCount)),
  });
  return row?.narrativeText ?? "";
}

/**
 * Updates `last_opened_at` and returns recap text when the player is returning
 * after a long break.
 */
type PlayRecapWorld = Pick<
  WorldRow,
  | "id"
  | "title"
  | "currentLocation"
  | "currentTimeLabel"
  | "turnCount"
  | "rollingSummary"
  | "lastOpenedAt"
  | "recapCache"
>;

export async function preparePlayRecap(
  world: PlayRecapWorld,
  userId: SessionUserId,
  db: Db,
  now: Date = new Date(),
): Promise<string | null> {
  const stale = isStalePlayReopen(world.lastOpenedAt, world.turnCount, now);

  let playRecap: string | null = null;
  let recapCache: RecapCache | null = world.recapCache;

  if (stale) {
    if (recapCacheValid(world.recapCache, world.turnCount)) {
      playRecap = world.recapCache!.text;
    } else {
      const latestNarrative = await latestSceneNarrative(db, world.id, world.turnCount);
      const text = await generatePlayRecap(
        world,
        world.rollingSummary,
        latestNarrative,
        userId,
        db,
      );
      recapCache = { text, turnCount: world.turnCount };
      playRecap = text;
      await db.update(worlds).set({ recapCache }).where(eq(worlds.id, world.id));
    }
  }

  await db.update(worlds).set({ lastOpenedAt: now }).where(eq(worlds.id, world.id));
  return playRecap;
}
