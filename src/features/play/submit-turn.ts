import {
  apiErrorResponseSchema,
  apiPaths,
  readTurnEvents,
  type ApiErrorBody,
  type TurnEvent,
  type TurnRequest,
} from "@/contracts";

const CONNECTION_LOST: ApiErrorBody = {
  code: "internal",
  message: "The connection dropped. Try your action again.",
  retryable: true,
};

/** Posts a turn and yields every streamed event. Failures become a single error body. */
export async function submitTurn(
  worldId: string,
  request: TurnRequest,
  onEvent: (event: TurnEvent) => void,
  signal: AbortSignal,
): Promise<{ ok: true } | { ok: false; error: ApiErrorBody }> {
  try {
    const response = await fetch(apiPaths.turns(worldId), {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(request),
      signal,
    });
    if (!response.ok) {
      const parsed = apiErrorResponseSchema.safeParse(await response.json().catch(() => null));
      return parsed.success
        ? { ok: false, error: parsed.data.error }
        : { ok: false, error: CONNECTION_LOST };
    }
    if (!response.body) return { ok: false, error: CONNECTION_LOST };

    for await (const event of readTurnEvents(response.body)) {
      onEvent(event);
      if (event.type === "turn_failed") return { ok: false, error: event.error };
    }
    return { ok: true };
  } catch {
    return { ok: false, error: CONNECTION_LOST };
  }
}
