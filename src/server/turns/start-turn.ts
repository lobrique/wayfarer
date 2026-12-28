import "server-only";
import type { TurnEvent, TurnRequest } from "@/contracts";
import { encodeTurnEvent } from "@/contracts/turn";
import type { Db } from "@/db/client";
import type { SessionUserId } from "@/server/auth/gate";
import { toApiErrorBody } from "@/server/http/api-route";
import { getModelProvider, type ModelProvider } from "@/server/model";
import { runTurn } from "./run-turn";

export interface TurnDeps {
  db?: Db;
  provider?: ModelProvider;
}

/** Below the route's maxDuration so the player gets an error rather than a dropped connection. */
const TIME_LIMIT_MS = 280_000;
const KEEP_ALIVE_MS = 15_000;

/** The response body for one turn. Nothing is saved until the stream ends successfully. */
export function streamTurn(
  worldId: string,
  userId: SessionUserId,
  request: TurnRequest,
  deps: TurnDeps = {},
): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  let stop = () => {};

  return new ReadableStream({
    start(controller) {
      const send = (line: string) => controller.enqueue(encoder.encode(line));
      let isOpen = true;
      const keepAlive = setInterval(() => send("\n"), KEEP_ALIVE_MS);
      stop = () => {
        isOpen = false;
        clearInterval(keepAlive);
      };

      const finish = (event: TurnEvent) => {
        if (!isOpen) return;
        stop();
        send(encodeTurnEvent(event));
        controller.close();
      };

      const sink = (event: Exclude<TurnEvent, { type: "turn_failed" }>) =>
        send(encodeTurnEvent(event));

      void (async () => {
        const db = deps.db ?? (await (await import("@/db/client")).getDb());
        try {
          await runTurn(worldId, userId, request, sink, AbortSignal.timeout(TIME_LIMIT_MS), {
            db,
            provider: deps.provider ?? getModelProvider(),
          });
          if (isOpen) {
            stop();
            controller.close();
          }
        } catch (error: unknown) {
          finish({ type: "turn_failed", error: toApiErrorBody(error) });
        }
      })();
    },
    cancel() {
      stop();
    },
  });
}
