import {
  apiErrorResponseSchema,
  apiPaths,
  useInventoryItemResponseSchema,
  type ApiErrorBody,
  type UseInventoryItemResponse,
} from "@/contracts";

const CONNECTION_LOST: ApiErrorBody = {
  code: "internal",
  message: "Wayfarer could not be reached. Check your connection.",
  retryable: true,
};

export async function postUseInventoryItem(
  worldId: string,
  itemId: string,
): Promise<{ ok: true; body: UseInventoryItemResponse } | { ok: false; error: ApiErrorBody }> {
  let response: Response;
  try {
    response = await fetch(apiPaths.useInventoryItem(worldId), {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ itemId }),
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
  return { ok: true, body: useInventoryItemResponseSchema.parse(await response.json()) };
}
