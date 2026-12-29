import "server-only";
import type { CreateWorldEvent, CreateWorldRequest } from "@/contracts";
import { getDb, type Db } from "@/db/client";
import type { SessionUserId } from "@/server/auth/gate";
import { toApiErrorBody } from "@/server/http/api-route";
import { assertValidCharacterTraits } from "@/server/characters/validate-traits";
import { getModelProvider, type ModelProvider } from "@/server/model";
import { assertSharedCoopRequest } from "./assert-shared-coop";
import { generateWorld } from "./generate";
import { mirrorWorldToPartnerLibrary } from "./mirror-partner-world";
import { findCreatedWorld, saveWorld } from "./save";

type Progress = Extract<CreateWorldEvent, { type: "progress" }>;

export interface CreationJob {
  /** The new world's id. */
  result: Promise<string>;
  /** Calls back with the current stage, then each later one. Returns an unsubscribe function. */
  watch(listener: (progress: Progress) => void): () => void;
}

export interface CreationDeps {
  db?: Db;
  provider?: ModelProvider;
}

/** Below the route's maxDuration, so the player gets an error rather than a dropped connection. */
const TIME_LIMIT_MS = 280_000;
/** Safari gives up on a connection that is silent for 60 seconds. */
const KEEP_ALIVE_MS = 15_000;

const running = new Map<string, CreationJob>();

const creationKey = (userId: SessionUserId, requestId: string) => `${userId}:${requestId}`;

/**
 * Starts making a world, or joins the attempt already running for the same
 * user and request. Two servers can still generate at once; `saveWorld` keeps only one.
 */
export function startCreation(
  request: CreateWorldRequest,
  deps: CreationDeps = {},
  userId: SessionUserId,
): CreationJob {
  const key = creationKey(userId, request.requestId);
  const existing = running.get(key);
  if (existing) return existing;

  const listeners = new Set<(progress: Progress) => void>();
  let latest: Progress | undefined;

  async function run(): Promise<string> {
    const db = deps.db ?? (await getDb());
    const saved = await findCreatedWorld(request.requestId, db, userId);
    if (saved) return saved;
    assertValidCharacterTraits(request);
    assertSharedCoopRequest(request, userId);

    const report = (stage: Progress["stage"], title: string | null) => {
      latest = { type: "progress", stage, title };
      for (const listener of listeners) listener(latest);
    };
    const generated = await generateWorld(
      request,
      deps.provider ?? getModelProvider(),
      report,
      AbortSignal.timeout(TIME_LIMIT_MS),
      { userId, db },
    );
    report("saving", request.title);
    const worldId = await saveWorld(request, generated, db, userId);
    if (request.sharedCoop.mode === "partner_libraries") {
      await mirrorWorldToPartnerLibrary(worldId, db).catch(() => undefined);
    }
    return worldId;
  }

  const job: CreationJob = {
    result: run().finally(() => running.delete(key)),
    watch(listener) {
      listeners.add(listener);
      if (latest) listener(latest);
      return () => listeners.delete(listener);
    },
  };
  running.set(key, job);
  return job;
}

/** The response body for one client. The job carries on if that client goes away. */
export function streamCreation(job: CreationJob): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  let stop = () => {};

  return new ReadableStream({
    start(controller) {
      const send = (line: string) => controller.enqueue(encoder.encode(`${line}\n`));
      const sendEvent = (event: CreateWorldEvent) => send(JSON.stringify(event));
      let isOpen = true;
      const unwatch = job.watch(sendEvent);
      const keepAlive = setInterval(() => send(""), KEEP_ALIVE_MS);
      stop = () => {
        isOpen = false;
        unwatch();
        clearInterval(keepAlive);
      };

      const finish = (event: CreateWorldEvent) => {
        if (!isOpen) return;
        stop();
        sendEvent(event);
        controller.close();
      };
      job.result.then(
        (worldId) => finish({ type: "world_created", worldId }),
        (error: unknown) => finish({ type: "creation_failed", error: toApiErrorBody(error) }),
      );
    },
    cancel() {
      stop();
    },
  });
}
