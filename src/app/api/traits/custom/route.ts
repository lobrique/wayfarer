import { generateCustomTraitRequestSchema, generatedCustomTraitSchema } from "@/contracts";
import { generateCustomTrait } from "@/server/characters/generate-custom-trait";
import { apiRoute, readJson } from "@/server/http/api-route";

export const POST = apiRoute(async (request) => {
  const body = await readJson(request, generateCustomTraitRequestSchema);
  const trait = await generateCustomTrait(body);
  return Response.json(generatedCustomTraitSchema.parse(trait));
});
