import { apiErrorResponseSchema, type ApiErrorCode } from "@/contracts";

const TIMEOUT_MS = 15_000;

/** A save that failed. The message can be shown to the player. */
export class SaveError extends Error {
  override readonly name = "SaveError";

  constructor(
    message: string,
    /** Null when no answer arrived. */
    readonly code: ApiErrorCode | null,
  ) {
    super(message);
  }
}

export async function saveJson(url: string, method: "PATCH" | "PUT", body: unknown): Promise<void> {
  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new SaveError("Wayfarer could not be reached. Check your connection.", null);
  }
  if (response.ok) return;
  const parsed = apiErrorResponseSchema.safeParse(await response.json().catch(() => null));
  throw parsed.success
    ? new SaveError(parsed.data.error.message, parsed.data.error.code)
    : new SaveError("Something went wrong. Try again.", "internal");
}

export function toSaveError(error: unknown): SaveError {
  if (error instanceof SaveError) return error;
  console.error(error);
  return new SaveError("Something went wrong. Try again.", "internal");
}
