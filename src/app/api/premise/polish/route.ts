import { generatePremisePolishRequestSchema, generatedPremisePolishSchema } from "@/contracts";
import { generatePremisePolish } from "@/server/creation/generate-premise-polish";
import { apiRoute, readJson } from "@/server/http/api-route";

export const POST = apiRoute(async (request) => {
  const body = await readJson(request, generatePremisePolishRequestSchema);
  const polished = await generatePremisePolish(body);
  return Response.json(generatedPremisePolishSchema.parse(polished));
});
