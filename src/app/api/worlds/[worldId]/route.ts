import { apiRoute } from "@/server/http/api-route";
import { deleteWorld } from "@/server/world-data/delete-world";

export const DELETE = apiRoute<{ worldId: string }>(async (_request, { worldId }, session) => {
  await deleteWorld(worldId, session.userId);
  return new Response(null, { status: 204 });
});
