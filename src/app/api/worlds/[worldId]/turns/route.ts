import { turnRequestSchema, TURN_STREAM_CONTENT_TYPE } from "@/contracts";
import { apiRoute, readJson } from "@/server/http/api-route";
import { streamTurn } from "@/server/turns/start-turn";

export const maxDuration = 300;

export const POST = apiRoute<{ worldId: string }>(async (request, { worldId }, session) => {
  const body = await readJson(request, turnRequestSchema);
  return new Response(streamTurn(worldId, session.userId, body), {
    headers: { "content-type": TURN_STREAM_CONTENT_TYPE, "cache-control": "no-store" },
  });
});
