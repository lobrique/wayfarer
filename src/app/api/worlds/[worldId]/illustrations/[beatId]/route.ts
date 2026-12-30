import { illustrationJobResponseSchema } from "@/contracts";
import { getDb } from "@/db/client";
import { ApiError, apiRoute } from "@/server/http/api-route";
import { getIllustrationJob } from "@/server/illustration/get-job";
import { requireOwnedWorld } from "@/server/world-data/load";

export const GET = apiRoute<{ worldId: string; beatId: string }>(
  async (_request, { worldId, beatId }, session) => {
    await requireOwnedWorld(worldId, session.userId);
    const job = await getIllustrationJob(await getDb(), worldId, beatId);
    if (!job) {
      throw new ApiError("not_found", "No illustration for that beat.");
    }
    return Response.json(illustrationJobResponseSchema.parse(job));
  },
);
