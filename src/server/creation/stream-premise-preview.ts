import "server-only";
import {
  JSON_LINES_CONTENT_TYPE,
  type GeneratePremisePreviewRequest,
  type PremisePreviewStreamEvent,
} from "@/contracts";
import type { Db } from "@/db/client";
import type { SessionUserId } from "@/server/auth/gate";
import { toApiErrorBody } from "@/server/http/api-route";
import { getModelProvider, type ModelProvider } from "@/server/model";
import { generatePremisePreviewTriple, type PremisePreviewDeps } from "./generate-premise-preview";

export { JSON_LINES_CONTENT_TYPE as PREMISE_PREVIEW_STREAM_CONTENT_TYPE };

const KEEP_ALIVE_MS = 15_000;

export function streamPremisePreviewTriple(
  request: GeneratePremisePreviewRequest,
  provider: ModelProvider = getModelProvider(),
  deps?: PremisePreviewDeps,
): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();

  return new ReadableStream({
    async start(controller) {
      const send = (event: PremisePreviewStreamEvent) =>
        controller.enqueue(encoder.encode(`${JSON.stringify(event)}\n`));
      const keepAlive = setInterval(() => controller.enqueue(encoder.encode("\n")), KEEP_ALIVE_MS);
      try {
        const preview = await generatePremisePreviewTriple(request, provider, deps, (progress) =>
          send(progress),
        );
        send({ phase: "done", preview });
        clearInterval(keepAlive);
        controller.close();
      } catch (error: unknown) {
        clearInterval(keepAlive);
        send({ phase: "failed", error: toApiErrorBody(error) });
        controller.close();
      }
    },
  });
}

export type PremisePreviewStreamDeps = PremisePreviewDeps & { userId: SessionUserId; db: Db };
