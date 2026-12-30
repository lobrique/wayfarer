import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { IllustrationBrief } from "@/contracts";
import type { DbConnection } from "@/db/client";
import { illustrationJobs } from "@/db/schema";
import { insertWorldFixture } from "@/fixtures/insert";
import { pellsLanding } from "@/fixtures/pells-landing";
import type { IllustrationImageAdapter } from "./adapters/types";
import { drainIllustrationQueue, runIllustrationConsumerOnce } from "./consumer";
import { claimNextIllustrationJob } from "./job-store";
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

const mockAdapter: IllustrationImageAdapter = {
  id: "mock",
  async generate() {
    return { bytes: new Uint8Array([0x89, 0x50, 0x4e, 0x47]), contentType: "image/png" };
  },
};

const failingAdapter: IllustrationImageAdapter = {
  id: "mock_fail",
  async generate() {
    throw new Error("GPU offline");
  },
};

let connection: DbConnection;
let worldId: string;

beforeAll(async () => {
  connection = await createTestDb();
  await insertWorldFixture(connection.db, pellsLanding);
  worldId = pellsLanding.world.id;
});

afterAll(async () => {
  vi.unstubAllEnvs();
  await connection.close();
});

async function insertPendingJob(): Promise<string> {
  const [row] = await connection.db
    .insert(illustrationJobs)
    .values({
      worldId,
      beatId: `beat-${crypto.randomUUID()}`,
      briefHash: crypto.randomUUID(),
      brief,
      status: "pending",
    })
    .returning({ id: illustrationJobs.id });
  if (!row) throw new Error("insert failed");
  return row.id;
}

describe("illustration job consumer", () => {
  it("claims pending jobs as running", async () => {
    const jobId = await insertPendingJob();
    const claimed = await claimNextIllustrationJob(connection.db);
    expect(claimed?.id).toBe(jobId);
    expect(claimed?.status).toBe("running");
  });

  it("transitions pending → ready with asset_url", async () => {
    vi.stubEnv("WAYFARER_ILLUSTRATION_PUBLIC_BASE_URL", "http://test.local");
    const jobId = await insertPendingJob();

    await runIllustrationConsumerOnce(connection.db, { adapter: mockAdapter });

    const row = await connection.db.query.illustrationJobs.findFirst({
      where: eq(illustrationJobs.id, jobId),
    });
    expect(row?.status).toBe("ready");
    expect(row?.assetUrl).toMatch(/^http:\/\/test\.local\/api\/illustrations\/assets\//);
    expect(row?.error).toBeNull();
  });

  it("marks failed when the adapter throws", async () => {
    const jobId = await insertPendingJob();
    await drainIllustrationQueue(connection.db, { adapter: failingAdapter });

    const row = await connection.db.query.illustrationJobs.findFirst({
      where: eq(illustrationJobs.id, jobId),
    });
    expect(row?.status).toBe("failed");
    expect(row?.error).toContain("GPU offline");
    expect(row?.assetUrl).toBeNull();
  });

  it("does not claim jobs without a stored brief", async () => {
    await connection.db.insert(illustrationJobs).values({
      worldId,
      beatId: "legacy-no-brief",
      briefHash: "legacy",
      status: "pending",
    });
    const claimed = await claimNextIllustrationJob(connection.db);
    expect(claimed).toBeNull();
  });
});
