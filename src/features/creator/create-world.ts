import {
  apiErrorResponseSchema,
  apiPaths,
  createWorldEventSchema,
  readJsonLines,
  type ApiErrorBody,
  type CreateWorldEvent,
  type CreateWorldRequest,
} from "@/contracts";

export type CreationProgress = Extract<CreateWorldEvent, { type: "progress" }>;

export type CreationResult = { worldId: string } | { error: ApiErrorBody };

const CONNECTION_LOST: ApiErrorBody = {
  code: "internal",
  message:
    "The connection dropped. Your world may still be on its way, so try again and we will pick it up.",
  retryable: true,
};

/** Posts the request and follows it to the end. Every failure becomes an `error` result. */
export async function createWorld(
  request: CreateWorldRequest,
  onProgress: (progress: CreationProgress) => void,
  signal: AbortSignal,
): Promise<CreationResult> {
  try {
    const response = await fetch(apiPaths.worlds(), {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(request),
      signal,
    });
    if (!response.ok) {
      const parsed = apiErrorResponseSchema.safeParse(await response.json().catch(() => null));
      return parsed.success ? { error: parsed.data.error } : { error: CONNECTION_LOST };
    }
    if (!response.body) return { error: CONNECTION_LOST };

    for await (const event of readJsonLines(response.body, createWorldEventSchema)) {
      if (event.type === "world_created") return { worldId: event.worldId };
      if (event.type === "creation_failed") return { error: event.error };
      onProgress(event);
    }
  } catch (error) {
    if (signal.aborted) throw error;
    // A dropped connection or a reply that is not ours, such as a proxy's error page.
  }
  return { error: CONNECTION_LOST };
}
