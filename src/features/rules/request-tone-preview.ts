import {
  apiErrorResponseSchema,
  apiPaths,
  generatedTonePreviewSchema,
  type ApiErrorBody,
  type GeneratedTonePreview,
  type GenerateTonePreviewRequest,
} from "@/contracts";

export type TonePreviewResult = { preview: GeneratedTonePreview } | { error: ApiErrorBody };

export async function requestTonePreview(
  body: GenerateTonePreviewRequest,
  signal?: AbortSignal,
): Promise<TonePreviewResult> {
  const response = await fetch(apiPaths.tonePreview(), {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });
  if (!response.ok) {
    return { error: apiErrorResponseSchema.parse(await response.json()).error };
  }
  return { preview: generatedTonePreviewSchema.parse(await response.json()) };
}
