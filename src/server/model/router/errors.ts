import "server-only";
import { APICallError, NoObjectGeneratedError, StreamProviderError } from "ai";
import { ModelError, type ModelErrorCode } from "../provider";
import { readRetryAt } from "./retry-at";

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
    const code = codeForStatus(error.statusCode);
    return new ModelError(code, `${modelId}${status}: ${error.message}`, {
      retryAt: code === "rate_limited" ? readRetryAt(error) : undefined,
    });
  }
  const name = error instanceof Error ? error.name : typeof error;
  return new ModelError("unavailable", `${modelId} failed: ${name}`);
}

function codeForStatus(status: number | undefined): ModelErrorCode {
  switch (status) {
    case 429:
      return "rate_limited";
    case 503:
    case 529:
      return "overloaded";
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

/** Another model may have room when this one does not. Other failures would only repeat. */
export const isOutOfCapacity = ({ code }: ModelError) =>
  code === "rate_limited" || code === "overloaded";

/**
 * The error to report once no model is left to try. It is `rate_limited` only when
 * every model was, because an overloaded one may answer again in seconds.
 */
export function combineFailures(failures: readonly [...ModelError[], ModelError]): ModelError {
  const last = failures[failures.length - 1] as ModelError;
  if (failures.length === 1 || !isOutOfCapacity(last)) return last;
  const code = failures.every((failure) => failure.code === "rate_limited")
    ? "rate_limited"
    : "overloaded";
  const times = failures.flatMap(({ retryAt }) => (retryAt ? [retryAt.getTime()] : []));
  return new ModelError(code, failures.map(({ message }) => message).join("; "), {
    // Whichever model recovers first can answer.
    retryAt: code === "rate_limited" && times.length ? new Date(Math.min(...times)) : undefined,
  });
}
