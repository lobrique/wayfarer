import { generateTonePreviewRequestSchema, generatedTonePreviewSchema } from "@/contracts";
import { generateTonePreview } from "@/server/creation/generate-tone-preview";
import { apiRoute, readJson } from "@/server/http/api-route";

export const POST = apiRoute(async (request) => {
  const body = await readJson(request, generateTonePreviewRequestSchema);
  const preview = await generateTonePreview(body);
  return Response.json(generatedTonePreviewSchema.parse(preview));
});
