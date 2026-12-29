import { generatePremisePreviewRequestSchema, generatedPremisePreviewSchema } from "@/contracts";
import { getDb } from "@/db/client";
import { generatePremisePreview } from "@/server/creation/generate-premise-preview";
import { apiRoute, readJson } from "@/server/http/api-route";

export const POST = apiRoute(async (request, _params, session) => {
  const body = await readJson(request, generatePremisePreviewRequestSchema);
  const preview = await generatePremisePreview(body, undefined, {
    userId: session.userId,
    db: await getDb(),
  });
  return Response.json(generatedPremisePreviewSchema.parse(preview));
});
