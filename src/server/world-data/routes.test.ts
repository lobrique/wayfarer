import { eq } from "drizzle-orm";
import { NextRequest } from "next/server";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { apiErrorResponseSchema } from "@/contracts";
import { DELETE } from "@/app/api/worlds/[worldId]/route";
import type { DbConnection } from "@/db/client";
import * as schema from "@/db/schema";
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

async function call({
  id = worldId,
  signedIn = true,
  userId = "primary",
}: { id?: string; signedIn?: boolean; userId?: "primary" | "partner" } = {}) {
  const headers = new Headers();
  if (signedIn) {
    headers.set("cookie", `${SESSION_COOKIE}=${await createSessionToken(config, userId)}`);
  }
  const request = new NextRequest(`http://localhost/api/worlds/${id}`, {
    method: "DELETE",
    headers,
  });
  return DELETE(request, { params: Promise.resolve({ worldId: id }) });
}

async function errorOf(response: Response) {
  const { error } = apiErrorResponseSchema.parse(await response.json());
  return { status: response.status, code: error.code };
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

describe("DELETE world", () => {
  it("soft-deletes the world but keeps its story data", async () => {
    expect(await connection.db.$count(worlds)).toBe(1);
    const response = await call();
    expect(response.status).toBe(204);
    expect(await connection.db.$count(worlds)).toBe(1);
  });

  it("hides a soft-deleted world from the library", async () => {
    expect((await call()).status).toBe(204);
    const [row] = await connection.db
      .select({ deletedAt: worlds.deletedAt })
      .from(worlds)
      .where(eq(worlds.id, worldId));
    expect(row?.deletedAt).toBeInstanceOf(Date);
    expect(await connection.db.$count(schema.scenes)).toBeGreaterThan(0);
  });

  it("needs a session", async () => {
    const response = await call({ signedIn: false });
    expect(await errorOf(response)).toEqual({ status: 401, code: "unauthorized" });
    expect(await connection.db.$count(worlds)).toBe(1);
  });

  it("answers not found for a world in the other library", async () => {
    const response = await call({ userId: "partner" });
    expect(await errorOf(response)).toEqual({ status: 404, code: "not_found" });
    expect(await connection.db.$count(worlds)).toBe(1);
  });

  it.each([crypto.randomUUID(), "nonsense"])("answers not found for world %s", async (id) => {
    expect(await errorOf(await call({ id }))).toEqual({ status: 404, code: "not_found" });
    expect(await connection.db.$count(worlds)).toBe(1);
  });

  it("answers not found when the world was already soft-deleted", async () => {
    await connection.db
      .update(worlds)
      .set({ deletedAt: new Date() })
      .where(eq(worlds.id, worldId));
    expect(await errorOf(await call())).toEqual({ status: 404, code: "not_found" });
  });

  it("answers not found when the row was purged", async () => {
    await connection.db.delete(worlds).where(eq(worlds.id, worldId));
    expect(await errorOf(await call())).toEqual({ status: 404, code: "not_found" });
  });
});
