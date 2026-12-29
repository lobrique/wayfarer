import { useInventoryItemRequestSchema, useInventoryItemResponseSchema } from "@/contracts";
import { apiRoute, readJson } from "@/server/http/api-route";
import { useInventoryItem } from "@/server/inventory/use-item";

export const POST = apiRoute<{ worldId: string }>(async (request, { worldId }, session) =>
  Response.json(
    useInventoryItemResponseSchema.parse(
      await useInventoryItem(
        worldId,
        session.userId,
        (await readJson(request, useInventoryItemRequestSchema)).itemId,
      ),
    ),
  ),
);
