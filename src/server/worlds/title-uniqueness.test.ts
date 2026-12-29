import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/server/http/api-route";
import type { DbConnection } from "@/db/client";
import { worlds } from "@/db/schema";
import { copyWorldFixture } from "@/fixtures/copy";
import { insertWorldFixture } from "@/fixtures/insert";
import { pellsLanding } from "@/fixtures/pells-landing";
import { saveWorld } from "@/server/creation/save";
import { createFakeModelProvider } from "@/server/model/fake";
import { generateWorld } from "@/server/creation/generate";
import { createWorldRequestSchema, DEFAULT_WORLD_SETTINGS } from "@/contracts";
import { TEST_TRAITS } from "@/features/creator/test-traits";
import { createTestDb } from "@/test/db";
import { loadLibrary } from "@/server/world-data/load";

const uniqueViolation = { cause: { code: "23505" } };

let connection: DbConnection;
vi.mock("@/db/client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/db/client")>()),
  getDb: async () => connection.db,
}));

beforeAll(async () => {
  connection = await createTestDb();
});
afterAll(() => connection.close());
beforeEach(async () => {
  await connection.db.delete(worlds);
  await insertWorldFixture(connection.db, pellsLanding);
});

describe("world title uniqueness per library", () => {
  it("rejects a second active world with the same title in one library", async () => {
    const twin = copyWorldFixture(pellsLanding, 9, pellsLanding.world.title);
    twin.world.userId = "primary";
    await expect(connection.db.insert(worlds).values(twin.world)).rejects.toMatchObject(
      uniqueViolation,
    );
  });

  it("treats titles as the same regardless of case", async () => {
    const twin = copyWorldFixture(pellsLanding, 10, pellsLanding.world.title.toUpperCase());
    twin.world.userId = "primary";
    await expect(connection.db.insert(worlds).values(twin.world)).rejects.toMatchObject(
      uniqueViolation,
    );
  });

  it("allows the same title in the partner library", async () => {
    const partner = copyWorldFixture(pellsLanding, 11, pellsLanding.world.title);
    partner.world.userId = "partner";
    await insertWorldFixture(connection.db, partner);
    const libraries = await Promise.all([
      loadLibrary("primary", connection.db),
      loadLibrary("partner", connection.db),
    ]);
    expect(libraries[0]!.worlds).toHaveLength(1);
    expect(libraries[1]!.worlds).toHaveLength(1);
    expect(libraries[0]!.worlds[0]!.title).toBe(libraries[1]!.worlds[0]!.title);
  });

  it("allows reusing a title after the earlier world was soft-deleted", async () => {
    const replacement = copyWorldFixture(pellsLanding, 12, pellsLanding.world.title);
    replacement.world.userId = "primary";
    await connection.db
      .update(worlds)
      .set({ deletedAt: new Date() })
      .where(eq(worlds.id, pellsLanding.world.id));
    await insertWorldFixture(connection.db, replacement);
    const library = await loadLibrary("primary", connection.db);
    expect(library.worlds).toHaveLength(1);
    expect(library.worlds[0]!.id).toBe(replacement.world.id);
  });

  it("surfaces duplicate titles from saveWorld as invalid_request", async () => {
    const request = createWorldRequestSchema.parse({
      requestId: crypto.randomUUID(),
      preset: "low_magic_frontier",
      character: {
        name: "Ansel Birch",
        bio: "A retired bell-founder.",
        traits: [...TEST_TRAITS],
      },
      openingPremise: null,
      settings: DEFAULT_WORLD_SETTINGS,
    });
    const provider = createFakeModelProvider();
    const generated = await generateWorld(request, provider, () => {}, undefined, {
      userId: "primary",
      db: connection.db,
    });
    generated.world.title = pellsLanding.world.title;
    try {
      await saveWorld(request, generated, connection.db, "primary");
      expect.fail("expected duplicate title to throw");
    } catch (error) {
      expect(error).toBeInstanceOf(ApiError);
      expect(error).toMatchObject({ code: "invalid_request" });
    }
  });
});
