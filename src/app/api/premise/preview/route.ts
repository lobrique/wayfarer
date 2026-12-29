import { generatePremisePreviewRequestSchema, generatedPremisePreviewSchema } from "@/contracts";
import { generatePremisePreview } from "@/server/creation/generate-premise-preview";
import { apiRoute, readJson } from "@/server/http/api-route";

export const POST = apiRoute(async (request) => {
  const body = await readJson(request, generatePremisePreviewRequestSchema);
  const preview = await generatePremisePreview(body);
  return Response.json(generatedPremisePreviewSchema.parse(preview));
});
