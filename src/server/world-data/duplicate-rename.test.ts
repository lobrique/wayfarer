import { eq } from "drizzle-orm";
import { NextRequest } from "next/server";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { apiErrorResponseSchema } from "@/contracts";
import { PATCH } from "@/app/api/worlds/[worldId]/route";
import { POST as POST_DUPLICATE } from "@/app/api/worlds/[worldId]/duplicate/route";
import type { DbConnection } from "@/db/client";
import { worlds } from "@/db/schema";
import { copyWorldFixture } from "@/fixtures/copy";
import { insertWorldFixture } from "@/fixtures/insert";
import { pellsLanding } from "@/fixtures/pells-landing";
import { createSessionToken, SESSION_COOKIE } from "@/server/auth/session";
import { loadLibrary } from "@/server/world-data/load";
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

async function sessionHeaders(userId: "primary" | "partner" = "primary") {
  const headers = new Headers();
  headers.set("cookie", `${SESSION_COOKIE}=${await createSessionToken(config, userId)}`);
  return headers;
}

async function errorOf(response: Response) {
  const { error } = apiErrorResponseSchema.parse(await response.json());
  return { status: response.status, code: error.code, message: error.message };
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

describe("PATCH world (rename)", () => {
  async function rename(title: string, id = worldId, signedIn = true) {
    const headers = signedIn ? await sessionHeaders() : new Headers();
    const request = new NextRequest(`http://localhost/api/worlds/${id}`, {
      method: "PATCH",
      headers: { ...Object.fromEntries(headers), "content-type": "application/json" },
      body: JSON.stringify({ title }),
    });
    return PATCH(request, { params: Promise.resolve({ worldId: id }) });
  }

  it("renames an owned world", async () => {
    const response = await rename("Surveyors at the Sluice");
    expect(response.status).toBe(200);
    const body = await response.json();
    expect(body).toEqual({ title: "Surveyors at the Sluice" });
    const library = await loadLibrary("primary", connection.db);
    expect(library.worlds[0]!.title).toBe("Surveyors at the Sluice");
  });

  it("rejects a title that another active world already uses", async () => {
    const other = copyWorldFixture(pellsLanding, 99, "Harbor Ledger");
    await insertWorldFixture(connection.db, other);
    const result = await errorOf(await rename("harbor ledger"));
    expect(result).toMatchObject({ status: 400, code: "invalid_request" });
  });

  it("needs a session", async () => {
    expect(await errorOf(await rename("New Name", worldId, false))).toEqual({
      status: 401,
      code: "unauthorized",
      message: expect.any(String),
    });
  });

  it("answers not found for another library", async () => {
    const headers = await sessionHeaders("partner");
    const request = new NextRequest(`http://localhost/api/worlds/${worldId}`, {
      method: "PATCH",
      headers: { ...Object.fromEntries(headers), "content-type": "application/json" },
      body: JSON.stringify({ title: "Nope" }),
    });
    expect(await errorOf(await PATCH(request, { params: Promise.resolve({ worldId }) }))).toEqual({
      status: 404,
      code: "not_found",
      message: expect.any(String),
    });
  });
});

describe("POST duplicate world", () => {
  async function duplicate(
    id = worldId,
    signedIn = true,
    userId: "primary" | "partner" = "primary",
  ) {
    const headers = signedIn ? await sessionHeaders(userId) : new Headers();
    const request = new NextRequest(`http://localhost/api/worlds/${id}/duplicate`, {
      method: "POST",
      headers,
    });
    return POST_DUPLICATE(request, { params: Promise.resolve({ worldId: id }) });
  }

  it("creates a second world with new id, title and banner seeds", async () => {
    const before = await connection.db.$count(worlds);
    const response = await duplicate();
    expect(response.status).toBe(200);
    const { worldId: copyId } = await response.json();
    expect(copyId).not.toBe(worldId);
    expect(await connection.db.$count(worlds)).toBe(before + 1);

    const rows = await connection.db.select().from(worlds).orderBy(worlds.createdAt);
    const original = rows.find((row) => row.id === worldId)!;
    const copy = rows.find((row) => row.id === copyId)!;
    expect(copy.title).not.toBe(original.title);
    expect(copy.titleSeed).not.toBe(original.titleSeed);
    expect(copy.bannerSeed).not.toBe(original.bannerSeed);
    expect(copy.turnCount).toBe(original.turnCount);
    expect(copy.rollingSummary).toBe(original.rollingSummary);

    const library = await loadLibrary("primary", connection.db);
    expect(library.worlds.length).toBe(before + 1);
    expect(library.worlds.some((w) => w.id === copyId)).toBe(true);
  });

  it("needs a session", async () => {
    expect(await errorOf(await duplicate(worldId, false))).toEqual({
      status: 401,
      code: "unauthorized",
      message: expect.any(String),
    });
  });

  it("answers not found for another library", async () => {
    expect(await errorOf(await duplicate(worldId, true, "partner"))).toEqual({
      status: 404,
      code: "not_found",
      message: expect.any(String),
    });
  });

  it("answers not found when the source was soft-deleted", async () => {
    await connection.db.update(worlds).set({ deletedAt: new Date() }).where(eq(worlds.id, worldId));
    expect(await errorOf(await duplicate())).toEqual({
      status: 404,
      code: "not_found",
      message: expect.any(String),
    });
  });
});
