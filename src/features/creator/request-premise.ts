import {
  apiErrorResponseSchema,
  apiPaths,
  generatedPremisePolishSchema,
  generatedPremisePreviewSchema,
  type ApiErrorBody,
  type GeneratedPremisePolish,
  type GeneratedPremisePreview,
  type GeneratePremisePolishRequest,
  type GeneratePremisePreviewRequest,
} from "@/contracts";

export type PremisePreviewResult = { preview: GeneratedPremisePreview } | { error: ApiErrorBody };

export type PremisePolishResult = { polished: GeneratedPremisePolish } | { error: ApiErrorBody };

export async function requestPremisePreview(
  body: GeneratePremisePreviewRequest,
  signal?: AbortSignal,
): Promise<PremisePreviewResult> {
  const response = await fetch(apiPaths.premisePreview(), {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });
  if (!response.ok) {
    return { error: apiErrorResponseSchema.parse(await response.json()).error };
  }
  return { preview: generatedPremisePreviewSchema.parse(await response.json()) };
}

export async function requestPremisePolish(
  body: GeneratePremisePolishRequest,
  signal?: AbortSignal,
): Promise<PremisePolishResult> {
  const response = await fetch(apiPaths.premisePolish(), {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });
  if (!response.ok) {
    return { error: apiErrorResponseSchema.parse(await response.json()).error };
  }
  return { polished: generatedPremisePolishSchema.parse(await response.json()) };
}
