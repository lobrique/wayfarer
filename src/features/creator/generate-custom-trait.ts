import {
  apiErrorResponseSchema,
  apiPaths,
  generatedCustomTraitSchema,
  type ApiErrorBody,
  type GeneratedCustomTrait,
  type GenerateCustomTraitRequest,
} from "@/contracts";

export type CustomTraitResult = { trait: GeneratedCustomTrait } | { error: ApiErrorBody };

export async function requestCustomTrait(
  body: GenerateCustomTraitRequest,
  signal?: AbortSignal,
): Promise<CustomTraitResult> {
  const response = await fetch(apiPaths.customTrait(), {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
    signal,
  });
  if (!response.ok) {
    return { error: apiErrorResponseSchema.parse(await response.json()).error };
  }
  return { trait: generatedCustomTraitSchema.parse(await response.json()) };
}
