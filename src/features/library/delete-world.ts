import { apiErrorResponseSchema, apiPaths, type ApiErrorCode } from "@/contracts";

/** A delete that failed. The message can be shown to the player. */
export class DeleteWorldError extends Error {
  override readonly name = "DeleteWorldError";

  constructor(
    message: string,
    readonly code: ApiErrorCode | null,
  ) {
    super(message);
  }
}

export async function requestDeleteWorld(worldId: string): Promise<void> {
  let response: Response;
  try {
    response = await fetch(apiPaths.world(worldId), {
      method: "DELETE",
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    throw new DeleteWorldError("Wayfarer could not be reached. Check your connection.", null);
  }
  if (response.status === 204) return;
  const parsed = apiErrorResponseSchema.safeParse(await response.json().catch(() => null));
  throw parsed.success
    ? new DeleteWorldError(parsed.data.error.message, parsed.data.error.code)
    : new DeleteWorldError("Something went wrong. Try again.", "internal");
}
