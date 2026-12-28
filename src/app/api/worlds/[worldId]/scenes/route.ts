import { scenePageSchema } from "@/contracts";
import { ApiError, apiRoute } from "@/server/http/api-route";
import { loadScenes, requireOwnedWorld } from "@/server/world-data/load";

export const GET = apiRoute<{ worldId: string }>(async (request, { worldId }, session) => {
  const beforeRaw = request.nextUrl.searchParams.get("before");
  const before = beforeRaw === null ? undefined : Number.parseInt(beforeRaw, 10);
  if (beforeRaw !== null && (!Number.isFinite(before) || before! < 1)) {
    throw new ApiError("invalid_request", "before must be a positive turn number");
  }
  await requireOwnedWorld(worldId, session.userId);
  const page = await loadScenes(worldId, session.userId, { before });
  return Response.json(scenePageSchema.parse(page));
});
