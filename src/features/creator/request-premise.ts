import {
  apiErrorResponseSchema,
  apiPaths,
  generatedPremisePolishSchema,
  generatedPremisePreviewSchema,
  premisePreviewStreamEventSchema,
  readJsonLines,
  type ApiErrorBody,
  type GeneratedPremisePolish,
  type GeneratedPremisePreview,
  type GeneratePremisePolishRequest,
  type GeneratePremisePreviewRequest,
  type PremiseOption,
  type PremisePreviewStreamEvent,
} from "@/contracts";

export type PremisePreviewResult = { preview: GeneratedPremisePreview } | { error: ApiErrorBody };

export type PremisePolishResult = { polished: GeneratedPremisePolish } | { error: ApiErrorBody };

export type PremiseTripleStreamCallbacks = {
  onDrafting?: (optionIndex: number) => void;
  onOption?: (optionIndex: number, option: PremiseOption) => void;
};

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

/** Streams pick-from-three; uses NDJSON progress so the premise step does not look hung. */
export async function requestPremisePreviewTripleStream(
  body: GeneratePremisePreviewRequest,
  callbacks: PremiseTripleStreamCallbacks = {},
  signal?: AbortSignal,
): Promise<PremisePreviewResult> {
  const response = await fetch(apiPaths.premisePreviewStream(), {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ ...body, variant: "triple" as const }),
    signal,
  });
  if (!response.ok) {
    return { error: apiErrorResponseSchema.parse(await response.json()).error };
  }
  const bodyStream = response.body;
  if (!bodyStream) {
    return { error: { code: "internal", message: "Empty premise stream.", retryable: false } };
  }
  let done: Extract<PremisePreviewStreamEvent, { phase: "done" }> | undefined;
  for await (const event of readJsonLines(bodyStream, premisePreviewStreamEventSchema)) {
    if (event.phase === "drafting") {
      callbacks.onDrafting?.(event.option_index);
    } else if (event.phase === "option") {
      callbacks.onOption?.(event.option_index, event.option);
    } else if (event.phase === "failed") {
      return { error: event.error };
    } else if (event.phase === "done") {
      done = event;
    }
  }
  if (!done) {
    return {
      error: { code: "internal", message: "Premise stream ended early.", retryable: false },
    };
  }
  return { preview: done.preview };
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
