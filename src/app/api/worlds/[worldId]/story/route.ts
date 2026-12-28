import { updateStoryRequestSchema } from "@/contracts";
import { apiRoute, readJson } from "@/server/http/api-route";
import { updateStory } from "@/server/settings/update-world";

export const PUT = apiRoute<{ worldId: string }>(async (request, { worldId }) =>
  Response.json(await updateStory(worldId, await readJson(request, updateStoryRequestSchema))),
);
