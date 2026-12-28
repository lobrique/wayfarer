import {
  apiErrorResponseSchema,
  apiPaths,
  undoResponseSchema,
  type ApiErrorBody,
  type UndoResponse,
} from "@/contracts";

const CONNECTION_LOST: ApiErrorBody = {
  code: "internal",
  message: "Wayfarer could not be reached. Check your connection.",
  retryable: true,
};

export async function undoTurn(
  worldId: string,
  turnNumber: number,
): Promise<{ ok: true; body: UndoResponse } | { ok: false; error: ApiErrorBody }> {
  let response: Response;
  try {
    response = await fetch(apiPaths.undo(worldId), {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ turnNumber }),
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    return { ok: false, error: CONNECTION_LOST };
  }
  if (!response.ok) {
    const parsed = apiErrorResponseSchema.safeParse(await response.json().catch(() => null));
    return parsed.success
      ? { ok: false, error: parsed.data.error }
      : { ok: false, error: CONNECTION_LOST };
  }
  return { ok: true, body: undoResponseSchema.parse(await response.json()) };
}
