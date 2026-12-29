import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { characters, worlds } from "@/db/schema";
import { insertWorldFixture } from "@/fixtures/insert";
import { pellsLanding } from "@/fixtures/pells-landing";
import type { DbConnection } from "@/db/client";
import { createTestDb } from "@/test/db";
import { useInventoryItem } from "./use-item";

let connection: DbConnection;
const worldId = pellsLanding.world.id;

describe("useInventoryItem", () => {
  beforeAll(async () => {
    connection = await createTestDb();
  });
  afterAll(() => connection.close());
  beforeEach(() => insertWorldFixture(connection.db, pellsLanding));

  it("consumes a usable item and updates condition", async () => {
    const salve = pellsLanding.inventory.find((item) => item.isUsable);
    expect(salve).toBeDefined();
    const result = await useInventoryItem(worldId, "primary", salve!.id, connection.db);
    expect(result.inventory.find((item) => item.id === salve!.id)?.quantity).toBe(
      salve!.quantity - 1,
    );
    const row = await connection.db.query.characters.findFirst({
      where: eq(characters.worldId, worldId),
    });
    expect(row?.currentStatus).toBe("Feeling steadier.");
  });

  it("refuses inventory use in relationship mode", async () => {
    await connection.db
      .update(worlds)
      .set({ storyMode: "relationship" })
      .where(eq(worlds.id, worldId));
    const salve = pellsLanding.inventory.find((item) => item.isUsable)!;
    await expect(
      useInventoryItem(worldId, "primary", salve.id, connection.db),
    ).rejects.toMatchObject({
      code: "invalid_request",
    });
  });

  it("refuses non-usable items", async () => {
    const lamp = pellsLanding.inventory.find((item) => item.name === "Hooded Lamp")!;
    await expect(
      useInventoryItem(worldId, "primary", lamp.id, connection.db),
    ).rejects.toMatchObject({
      code: "invalid_request",
    });
  });
});
