import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { IllustrationBrief } from "@/contracts";
import type { DbConnection } from "@/db/client";
import { illustrationJobs, worlds } from "@/db/schema";
import { insertWorldFixture } from "@/fixtures/insert";
import { pellsLanding } from "@/fixtures/pells-landing";
import { hashIllustrationBrief } from "./brief-hash";
import { enqueueIllustrationJobs } from "./enqueue";
import { createTestDb } from "@/test/db";

const brief: IllustrationBrief = {
  beatType: "world_intro",
  beatId: "world_intro",
  setting: "A lantern pier at first bell.",
  cast: [{ roleLabel: "Harbor guide" }],
  mood: "Quiet anticipation",
  framing: "wide_establishing",
  stylePreset: "storybook_soft",
};

let connection: DbConnection;

beforeAll(async () => {
  connection = await createTestDb();
  await insertWorldFixture(connection.db, pellsLanding);
});
afterAll(async () => {
  vi.unstubAllEnvs();
  await connection.close();
});

describe("enqueueIllustrationJobs", () => {
  it("does nothing when the pipeline is off", async () => {
    vi.stubEnv("WAYFARER_ILLUSTRATIONS_ENABLED", "false");
    const worldId = pellsLanding.world.id;
    await connection.db.delete(illustrationJobs).where(eq(illustrationJobs.worldId, worldId));
    await enqueueIllustrationJobs(connection.db, {
      worldId,
      world: { illustrationsEnabled: false },
      briefs: [brief],
    });
    const rows = await connection.db.query.illustrationJobs.findMany({
      where: eq(illustrationJobs.worldId, worldId),
    });
    expect(rows).toHaveLength(0);
  });

  it("dedupes on brief hash when enqueued twice", async () => {
    vi.stubEnv("WAYFARER_ILLUSTRATIONS_ENABLED", "true");
    const worldId = pellsLanding.world.id;
    await connection.db.delete(illustrationJobs).where(eq(illustrationJobs.worldId, worldId));
    const input = {
      worldId,
      world: { illustrationsEnabled: false },
      briefs: [brief],
    };
    await enqueueIllustrationJobs(connection.db, input);
    await enqueueIllustrationJobs(connection.db, input);

    const rows = await connection.db.query.illustrationJobs.findMany({
      where: eq(illustrationJobs.worldId, worldId),
    });
    expect(rows).toHaveLength(1);
    expect(rows[0]?.status).toBe("pending");
    expect(rows[0]?.briefHash).toBe(hashIllustrationBrief(brief));
  });

  it("respects per-world illustrations_enabled without env", async () => {
    vi.stubEnv("WAYFARER_ILLUSTRATIONS_ENABLED", "false");
    const worldId = pellsLanding.world.id;
    await connection.db.delete(illustrationJobs).where(eq(illustrationJobs.worldId, worldId));
    await connection.db
      .update(worlds)
      .set({ illustrationsEnabled: true })
      .where(eq(worlds.id, worldId));

    await enqueueIllustrationJobs(connection.db, {
      worldId,
      world: { illustrationsEnabled: true },
      briefs: [brief],
    });
    const rows = await connection.db.query.illustrationJobs.findMany({
      where: eq(illustrationJobs.worldId, worldId),
    });
    expect(rows).toHaveLength(1);
  });
});
