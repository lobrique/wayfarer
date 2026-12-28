import "server-only";
import { createHmac } from "node:crypto";
import { eq, lt, sql } from "drizzle-orm";
import type { Db } from "@/db/client";
import { unlockAttempts } from "@/db/schema";

const MINUTE = 60_000;

/** Slows one guesser. */
const PER_CLIENT = { limit: 5, windowMs: 15 * MINUTE };
/**
 * Caps guesses spread over many addresses. Blocked clients do not count towards
 * it, so one address cannot lock everyone out. Signed-in devices are unaffected.
 */
const OVERALL = { limit: 100, windowMs: 60 * MINUTE };
const OVERALL_KEY = "overall";

const clientKey = (secret: string, clientAddress: string) =>
  createHmac("sha256", secret).update(`client:${clientAddress}`).digest("hex");

/** Counts the attempt in a single statement, so parallel guesses cannot slip past the limit. */
async function countAttempt(
  db: Db,
  key: string,
  { limit, windowMs }: { limit: number; windowMs: number },
  now: Date,
): Promise<boolean> {
  const windowStart = new Date(now.getTime() - windowMs).toISOString();
  const expired = sql`${unlockAttempts.windowStartedAt} <= ${windowStart}::timestamptz`;
  const [row] = await db
    .insert(unlockAttempts)
    .values({ key, count: 1, windowStartedAt: now })
    .onConflictDoUpdate({
      target: unlockAttempts.key,
      set: {
        count: sql`case when ${expired} then 1 else ${unlockAttempts.count} + 1 end`,
        windowStartedAt: sql`case when ${expired} then ${now.toISOString()}::timestamptz else ${unlockAttempts.windowStartedAt} end`,
      },
    })
    .returning({ count: unlockAttempts.count });
  return row !== undefined && row.count <= limit;
}

/** Call before comparing the passcode. False means refuse without checking it. */
export async function allowUnlockAttempt(
  db: Db,
  secret: string,
  clientAddress: string,
  now = new Date(),
): Promise<boolean> {
  return (
    (await countAttempt(db, clientKey(secret, clientAddress), PER_CLIENT, now)) &&
    (await countAttempt(db, OVERALL_KEY, OVERALL, now))
  );
}

/** Forgets this client's failures after a correct passcode, along with stale rows. */
export async function clearUnlockAttempts(
  db: Db,
  secret: string,
  clientAddress: string,
  now = new Date(),
): Promise<void> {
  await db.delete(unlockAttempts).where(eq(unlockAttempts.key, clientKey(secret, clientAddress)));
  await db
    .delete(unlockAttempts)
    .where(lt(unlockAttempts.windowStartedAt, new Date(now.getTime() - 24 * 60 * MINUTE)));
}
