import "server-only";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import type { UseInventoryItemResponse } from "@/contracts";
import { getDb, type Db } from "@/db/client";
import { characters, inventoryItems } from "@/db/schema";
import { asc, desc } from "drizzle-orm";
import type { SessionUserId } from "@/server/auth/gate";
import { ApiError } from "@/server/http/api-route";
import { adventureSystemsEnabled } from "@/server/world-data/story-mode";
import { ownedActiveWorld } from "@/server/world-data/scope";
import { toCharacter, toInventoryItem } from "@/server/world-data/views";

const worldNotFound = () => new ApiError("not_found", "That world no longer exists.");

function requireWorldId(worldId: string): void {
  if (!z.uuid().safeParse(worldId).success) throw worldNotFound();
}

const RESTORED_STATUS = "Feeling steadier.";

export async function useInventoryItem(
  worldId: string,
  userId: SessionUserId,
  itemId: string,
  db?: Db,
): Promise<UseInventoryItemResponse> {
  requireWorldId(worldId);
  if (!z.uuid().safeParse(itemId).success) {
    throw new ApiError("invalid_request", "That item is not in your pack.");
  }

  const database = db ?? (await getDb());

  return database.transaction(async (tx) => {
    const world = await tx.query.worlds.findFirst({
      where: ownedActiveWorld(worldId, userId),
    });
    if (!world) throw worldNotFound();
    if (world.endedAt) {
      throw new ApiError("invalid_request", "This story has ended.");
    }
    if (!adventureSystemsEnabled(world.storyMode)) {
      throw new ApiError("invalid_request", "Inventory use is not available in this story mode.");
    }

    const character = await tx.query.characters.findFirst({
      where: eq(characters.worldId, worldId),
      with: { traits: true },
    });
    if (!character) throw worldNotFound();

    const item = await tx.query.inventoryItems.findFirst({
      where: and(eq(inventoryItems.worldId, worldId), eq(inventoryItems.id, itemId)),
    });
    if (!item?.isUsable || !item.useEffect) {
      throw new ApiError("invalid_request", "That item cannot be used here.");
    }

    if (item.useEffect === "restore_condition") {
      await tx
        .update(characters)
        .set({ currentStatus: character.currentStatus.trim() ? RESTORED_STATUS : "" })
        .where(eq(characters.id, character.id));
    }

    const quantity = item.quantity - 1;
    if (quantity <= 0) {
      await tx.delete(inventoryItems).where(eq(inventoryItems.id, item.id));
    } else {
      await tx.update(inventoryItems).set({ quantity }).where(eq(inventoryItems.id, item.id));
    }

    const [savedCharacter, inventory] = await Promise.all([
      tx.query.characters.findFirst({
        where: eq(characters.id, character.id),
        with: { traits: true },
      }),
      tx.query.inventoryItems.findMany({
        where: eq(inventoryItems.worldId, worldId),
        orderBy: [desc(inventoryItems.isKeyItem), asc(inventoryItems.name)],
      }),
    ]);

    return {
      character: toCharacter(savedCharacter!, savedCharacter!.traits),
      inventory: inventory.map(toInventoryItem),
    };
  });
}
