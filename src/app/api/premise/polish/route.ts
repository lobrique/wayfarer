import { generatePremisePolishRequestSchema, generatedPremisePolishSchema } from "@/contracts";
import { getDb } from "@/db/client";
import { generatePremisePolish } from "@/server/creation/generate-premise-polish";
import { apiRoute, readJson } from "@/server/http/api-route";

export const POST = apiRoute(async (request, _params, session) => {
  const body = await readJson(request, generatePremisePolishRequestSchema);
  const polished = await generatePremisePolish(body, undefined, {
    userId: session.userId,
    db: await getDb(),
  });
  return Response.json(generatedPremisePolishSchema.parse(polished));
});
