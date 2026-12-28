import { after } from "next/server";
import { createWorldRequestSchema, JSON_LINES_CONTENT_TYPE } from "@/contracts";
import { startCreation, streamCreation } from "@/server/creation/create-world";
import { apiRoute, readJson } from "@/server/http/api-route";

/** Several model calls run one after another. */
export const maxDuration = 300;

export const POST = apiRoute(async (request, _params, session) => {
  const job = startCreation(await readJson(request, createWorldRequestSchema), {}, session.userId);
  // Keeps the server working if the phone locks or the player leaves the page.
  after(() => job.result.catch(() => {}));
  return new Response(streamCreation(job), {
    headers: { "content-type": JSON_LINES_CONTENT_TYPE, "cache-control": "no-store" },
  });
});
