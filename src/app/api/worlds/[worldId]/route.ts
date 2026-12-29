import { renameWorldRequestSchema, renameWorldResponseSchema } from "@/contracts";
import { apiRoute, readJson } from "@/server/http/api-route";
import { deleteWorld } from "@/server/world-data/delete-world";
import { renameWorld } from "@/server/world-data/rename-world";

export const PATCH = apiRoute<{ worldId: string }>(async (request, { worldId }, session) => {
  const { title } = await readJson(request, renameWorldRequestSchema);
  const result = await renameWorld(worldId, session.userId, title);
  return Response.json(renameWorldResponseSchema.parse(result));
});

export const DELETE = apiRoute<{ worldId: string }>(async (_request, { worldId }, session) => {
  await deleteWorld(worldId, session.userId);
  return new Response(null, { status: 204 });
});
