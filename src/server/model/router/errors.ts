import "server-only";
import { APICallError, NoObjectGeneratedError, StreamProviderError } from "ai";
import { ModelError, type ModelErrorCode } from "../provider";

/**
 * Maps an SDK error to a `ModelError`. The original is never attached as `cause`:
 * it carries the prompt and the model's output, and callers log errors.
 */
export function toModelError(error: unknown, modelId: string, signal?: AbortSignal): ModelError {
  if (error instanceof ModelError) return error;
  if (signal?.aborted) return new ModelError("aborted", "The request was aborted");
  if (NoObjectGeneratedError.isInstance(error)) {
    return error.finishReason === "content-filter"
      ? new ModelError("refused", `${modelId} declined to answer`)
      : new ModelError("invalid_output", `${modelId} returned output that does not fit the schema`);
  }
  // Only these messages come from the provider. Others can quote the model's output.
  if (APICallError.isInstance(error) || StreamProviderError.isInstance(error)) {
    const status = error.statusCode === undefined ? "" : ` (HTTP ${error.statusCode})`;
    return new ModelError(codeForStatus(error.statusCode), `${modelId}${status}: ${error.message}`);
  }
  const name = error instanceof Error ? error.name : typeof error;
  return new ModelError("unavailable", `${modelId} failed: ${name}`);
}

function codeForStatus(status: number | undefined): ModelErrorCode {
  switch (status) {
    case 429:
      return "rate_limited";
    // Retrying cannot fix a bad key, an unpaid account or an unknown model id.
    // Google and xAI answer 400, not 401, to a bad key.
    case 400:
    case 401:
    case 402:
    case 403:
    case 404:
      return "misconfigured";
    default:
      return "unavailable";
  }
}
