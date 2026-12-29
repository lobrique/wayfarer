import { duplicateWorldResponseSchema } from "@/contracts";
import { apiRoute } from "@/server/http/api-route";
import { duplicateWorld } from "@/server/world-data/duplicate-world";

export const POST = apiRoute<{ worldId: string }>(async (_request, { worldId }, session) => {
  const result = await duplicateWorld(worldId, session.userId);
  return Response.json(duplicateWorldResponseSchema.parse(result));
});
