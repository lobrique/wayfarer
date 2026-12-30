import { generatePremisePreviewRequestSchema } from "@/contracts";
import { getDb } from "@/db/client";
import {
  PREMISE_PREVIEW_STREAM_CONTENT_TYPE,
  streamPremisePreviewTriple,
} from "@/server/creation/stream-premise-preview";
import { ApiError, apiRoute, readJson } from "@/server/http/api-route";

export const POST = apiRoute(async (request, _params, session) => {
  const body = await readJson(request, generatePremisePreviewRequestSchema);
  if (body.variant !== "triple") {
    throw new ApiError("invalid_request", "Only triple variant can stream.");
  }
  const stream = streamPremisePreviewTriple(body, undefined, {
    userId: session.userId,
    db: await getDb(),
  });
  return new Response(stream, {
    headers: { "content-type": PREMISE_PREVIEW_STREAM_CONTENT_TYPE, "cache-control": "no-store" },
  });
});
