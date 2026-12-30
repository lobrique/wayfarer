import { eq } from "drizzle-orm";
import { NextRequest } from "next/server";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { apiErrorResponseSchema, worldSettingsSchema } from "@/contracts";
import { PATCH } from "@/app/api/worlds/[worldId]/settings/route";
import { PUT } from "@/app/api/worlds/[worldId]/story/route";
import type { DbConnection } from "@/db/client";
import { worlds } from "@/db/schema";
import { insertWorldFixture } from "@/fixtures/insert";
import { pellsLanding } from "@/fixtures/pells-landing";
import { createSessionToken, SESSION_COOKIE } from "@/server/auth/session";
import { createTestDb } from "@/test/db";

let connection: DbConnection;
vi.mock("@/db/client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/db/client")>()),
  getDb: async () => connection.db,
}));

const config = {
  passcode: "primary-fake-pass",
  partnerPasscode: "partner-fake-pass",
  secret: crypto.randomUUID().repeat(2),
};
const worldId = pellsLanding.world.id;
const savedStory = pellsLanding.world.rollingSummary;

async function call(
  route: typeof PATCH,
  body: unknown,
  {
    id = worldId,
    signedIn = true,
    userId = "primary",
  }: { id?: string; signedIn?: boolean; userId?: "primary" | "partner" } = {},
) {
  const headers = new Headers();
  if (signedIn) {
    headers.set("cookie", `${SESSION_COOKIE}=${await createSessionToken(config, userId)}`);
  }
  const request = new NextRequest("http://localhost/api", {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
  return route(request, { params: Promise.resolve({ worldId: id }) });
}

async function errorOf(response: Response) {
  const { error } = apiErrorResponseSchema.parse(await response.json());
  return { status: response.status, code: error.code };
}

async function savedWorld() {
  const row = await connection.db.query.worlds.findFirst({ where: eq(worlds.id, worldId) });
  return row!;
}

beforeAll(async () => {
  vi.stubEnv("WAYFARER_PASSCODE", config.passcode);
  vi.stubEnv("WAYFARER_PARTNER_PASSCODE", config.partnerPasscode);
  vi.stubEnv("SESSION_SECRET", config.secret);
  connection = await createTestDb();
});
beforeEach(() => insertWorldFixture(connection.db, pellsLanding));
afterAll(async () => {
  vi.unstubAllEnvs();
  await connection.close();
});

describe("PATCH settings", () => {
  it("saves one setting and leaves the rest of the world alone", async () => {
    const response = await call(PATCH, { rngFrequency: "frequent" });
    expect(response.status).toBe(200);
    expect(await savedWorld()).toEqual({ ...pellsLanding.world, rngFrequency: "frequent" });
  });

  it("saves every setting", async () => {
    const settings = {
      tone: "Dry and unhurried",
      structure: "open_sandbox",
      consequences: "hardcore",
      turnLength: "novel",
      turnLengthAdaptive: true,
      rngFrequency: "off",
      tapToRoll: true,
      modelUsageStop: "rich" as const,
      toneCustom: "Dry and unhurried",
      mechanicsMode: "narrative_only" as const,
      heatLevel: "steamy" as const,
      romancePacing: "slow_burn" as const,
      readingLevel: "literary" as const,
      loveInterestMode: "triangle" as const,
    };
    const response = await call(PATCH, settings);
    expect(await response.json()).toEqual({
      ...settings,
      storyMode: "both",
      playerRomancePairing: pellsLanding.world.playerRomancePairing,
      npcRomancePairing: pellsLanding.world.npcRomancePairing,
      twistRevealMode: pellsLanding.world.twistRevealMode,
      twistRevealEarn: pellsLanding.world.twistRevealEarn,
      twistRevealNote: pellsLanding.world.twistRevealNote,
      magicTechLevel: pellsLanding.world.magicTechLevel,
    });
    expect(await savedWorld()).toMatchObject(settings);
  });

  it.each([{ modelUsageStop: "ultra" }, { rngFrequency: "always" }, { tone: "  " }])(
    "refuses %j",
    async (patch) => {
      const response = await call(PATCH, patch);
      expect(await errorOf(response)).toEqual({ status: 400, code: "invalid_request" });
      expect(await savedWorld()).toEqual(pellsLanding.world);
    },
  );

  it("ignores fields that are not settings", async () => {
    await call(PATCH, {
      turnLength: "novel",
      rollingSummary: "Gone.",
      turnCount: 0,
      worldBible: {},
    });
    expect(await savedWorld()).toEqual({ ...pellsLanding.world, turnLength: "novel" });
  });
});

describe("PUT story", () => {
  it("saves an edit of the current version", async () => {
    const response = await call(PUT, {
      storySoFar: "  You kept the key.\n",
      baseStorySoFar: savedStory,
    });
    expect(await response.json()).toEqual({ storySoFar: "You kept the key." });
    expect(await savedWorld()).toEqual({
      ...pellsLanding.world,
      rollingSummary: "You kept the key.",
    });
  });

  it("does not overwrite a newer version", async () => {
    await connection.db.update(worlds).set({ rollingSummary: "Saved by a turn." });
    const response = await call(PUT, { storySoFar: "Mine.", baseStorySoFar: savedStory });
    expect(await errorOf(response)).toEqual({ status: 409, code: "edit_conflict" });
    expect((await savedWorld()).rollingSummary).toBe("Saved by a turn.");
  });

  it("lets only one of two edits of the same version through", async () => {
    const edits = ["First.", "Second."].map((storySoFar) =>
      call(PUT, { storySoFar, baseStorySoFar: savedStory }),
    );
    const statuses = (await Promise.all(edits)).map((response) => response.status);
    expect(statuses.sort()).toEqual([200, 409]);
  });

  it("accepts a retry of an edit that was already saved", async () => {
    const edit = { storySoFar: "Mine.", baseStorySoFar: savedStory };
    await call(PUT, edit);
    expect((await call(PUT, edit)).status).toBe(200);
  });

  it("requires the version the edit started from", async () => {
    const response = await call(PUT, { storySoFar: "Mine." });
    expect(await errorOf(response)).toEqual({ status: 400, code: "invalid_request" });
  });
});

describe.each([
  ["settings", PATCH, { turnLength: "novel" }],
  ["story", PUT, { storySoFar: "Mine.", baseStorySoFar: savedStory }],
] as const)("%s route", (_name, route, body) => {
  it("needs a session", async () => {
    const response = await call(route, body, { signedIn: false });
    expect(await errorOf(response)).toEqual({ status: 401, code: "unauthorized" });
    expect(await savedWorld()).toEqual(pellsLanding.world);
  });

  it("answers not found for a world in the other library", async () => {
    const response = await call(route, body, { userId: "partner" });
    expect(await errorOf(response)).toEqual({ status: 404, code: "not_found" });
    expect(await savedWorld()).toEqual(pellsLanding.world);
  });

  it.each([crypto.randomUUID(), "nonsense"])("answers not found for world %s", async (id) => {
    expect(await errorOf(await call(route, body, { id }))).toEqual({
      status: 404,
      code: "not_found",
    });
  });
});

it("sends exactly the contract fields, so nothing hidden can ride along", async () => {
  const settings = await (await call(PATCH, { turnLength: "novel" })).json();
  expect(Object.keys(settings).sort()).toEqual(Object.keys(worldSettingsSchema.shape).sort());

  const story = await call(PUT, { storySoFar: "Mine.", baseStorySoFar: savedStory });
  expect(Object.keys(await story.json())).toEqual(["storySoFar"]);

  const conflict = await call(PUT, { storySoFar: "Late.", baseStorySoFar: savedStory });
  expect(Object.keys((await conflict.json()).error).sort()).toEqual([
    "code",
    "message",
    "retryable",
  ]);
});
