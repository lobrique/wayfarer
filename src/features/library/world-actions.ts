import {
  apiErrorResponseSchema,
  apiPaths,
  duplicateWorldResponseSchema,
  renameWorldResponseSchema,
  type ApiErrorCode,
} from "@/contracts";

const TIMEOUT_MS = 15_000;

/** A library action that failed. The message can be shown to the player. */
export class WorldActionError extends Error {
  override readonly name = "WorldActionError";

  constructor(
    message: string,
    readonly code: ApiErrorCode | null,
  ) {
    super(message);
  }
}

async function request(url: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(url, { ...init, signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch {
    throw new WorldActionError("Wayfarer could not be reached. Check your connection.", null);
  }
}

function throwUnlessOk(response: Response): Promise<void> {
  if (response.ok) return Promise.resolve();
  return response
    .json()
    .catch(() => null)
    .then((body) => {
      const parsed = apiErrorResponseSchema.safeParse(body);
      throw parsed.success
        ? new WorldActionError(parsed.data.error.message, parsed.data.error.code)
        : new WorldActionError("Something went wrong. Try again.", "internal");
    });
}

export async function requestRenameWorld(worldId: string, title: string): Promise<string> {
  const response = await request(apiPaths.world(worldId), {
    method: "PATCH",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ title }),
  });
  await throwUnlessOk(response);
  return renameWorldResponseSchema.parse(await response.json()).title;
}

export async function requestDuplicateWorld(worldId: string): Promise<string> {
  const response = await request(apiPaths.duplicateWorld(worldId), { method: "POST" });
  await throwUnlessOk(response);
  return duplicateWorldResponseSchema.parse(await response.json()).worldId;
}

export async function requestDeleteWorld(worldId: string): Promise<void> {
  const response = await request(apiPaths.world(worldId), { method: "DELETE" });
  if (response.status === 204) return;
  await throwUnlessOk(response);
}
