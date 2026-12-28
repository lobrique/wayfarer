import { undoRequestSchema } from "@/contracts";
import { apiRoute, readJson } from "@/server/http/api-route";
import { undoTurn } from "@/server/turns/undo";

export const POST = apiRoute<{ worldId: string }>(async (request, { worldId }, session) =>
  Response.json(
    await undoTurn(
      worldId,
      session.userId,
      (await readJson(request, undoRequestSchema)).turnNumber,
    ),
  ),
);
