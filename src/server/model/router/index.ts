import "server-only";
import {
  generateText,
  NoObjectGeneratedError,
  Output,
  streamText,
  TypeValidationError,
  type FinishReason,
  type LanguageModelUsage,
} from "ai";
import { z } from "zod";
import {
  ModelError,
  type ModelMessage,
  type ModelProvider,
  type ModelRequest,
  type ModelStreamEvent,
  type ModelUsage,
} from "../provider";
import { readModelConfig, type ConfiguredModel, type ModelCandidates } from "./config";
import { combineFailures, isOutOfCapacity, toModelError } from "./errors";
import { chooseModelSlot, chooseReasoning } from "./slots";

export { createOllamaModelProvider, unloadOllamaModel } from "./ollama";
export type { OllamaAdapterOptions } from "./ollama";

/** Hidden reasoning counts toward a provider's output limit; callers size theirs for the answer. */
const REASONING_HEADROOM_TOKENS = 4096;

export interface ModelRouterOptions {
  /** Replaces the network in tests. */
  fetch?: typeof globalThis.fetch;
}

/** Throws `ModelError("misconfigured")` at once when a model or key is missing. */
export function createModelRouter(
  env: Readonly<Record<string, string | undefined>>,
  { fetch }: ModelRouterOptions = {},
): ModelProvider {
  const models = readModelConfig(env, fetch);

  const route = (request: ModelRequest) => {
    const slot = chooseModelSlot(request.task, request.routing);
    const settings = {
      instructions: request.system,
      messages: request.messages,
      reasoning: chooseReasoning(request.task, slot),
      maxOutputTokens:
        request.maxOutputTokens && request.maxOutputTokens + REASONING_HEADROOM_TOKENS,
      // The SDK would wait and retry a 429 itself, which delays the switch to the backup.
      maxRetries: 0,
      // xAI keeps responses for later retrieval unless told not to.
      providerOptions: { xai: { store: false } },
    };
    return { candidates: models[slot], settings };
  };

  return {
    async generateText(request) {
      const { candidates, settings } = route(request);
      return withBackup(candidates, request.signal, async ({ id, model }) => {
        const result = await generateText({ ...settings, model, abortSignal: request.signal });
        assertAnswered(id, result.finishReason, result.text);
        return { text: result.text, modelId: id, usage: toUsage(result.usage) };
      });
    },

    async generateObject(request) {
      const { candidates, settings } = route(request);
      const output = Output.object({ schema: request.schema });
      // Outside the callback, so the primary and its backup share a single retry.
      let correction: ModelMessage | null = null;

      return withBackup(candidates, request.signal, async ({ id, model }) => {
        const attempt = async () => {
          const result = await generateText({
            ...settings,
            model,
            output,
            messages: correction ? [...request.messages, correction] : request.messages,
            abortSignal: request.signal,
          });
          assertAnswered(id, result.finishReason, result.text);
          return {
            object: result.output as z.output<typeof request.schema>,
            modelId: id,
            usage: toUsage(result.usage),
          };
        };
        try {
          return await attempt();
        } catch (error) {
          if (correction || toModelError(error, id, request.signal).code !== "invalid_output") {
            throw error;
          }
          correction = { role: "user", content: describeMistake(error) };
          return attempt();
        }
      });
    },

    async *streamText(request) {
      const { candidates, settings } = route(request);
      const failures: ModelError[] = [];
      let hasSentText = false;
      for (const { id, model } of candidates) {
        try {
          for await (const event of streamModel(id, { ...settings, model }, request.signal)) {
            if (event.type === "delta") hasSentText = true;
            yield event;
          }
          return;
        } catch (error) {
          const failure = toModelError(error, id, request.signal);
          if (!isOutOfCapacity(failure) || failures.length + 1 === candidates.length) {
            throw combineFailures([...failures, failure]);
          }
          failures.push(failure);
          if (hasSentText) yield { type: "reset" };
          hasSentText = false;
        }
      }
    },
  };
}

async function withBackup<T>(
  candidates: ModelCandidates,
  signal: AbortSignal | undefined,
  call: (candidate: ConfiguredModel) => Promise<T>,
): Promise<T> {
  const failures: ModelError[] = [];
  for (const candidate of candidates) {
    try {
      return await call(candidate);
    } catch (error) {
      const failure = toModelError(error, candidate.id, signal);
      if (!isOutOfCapacity(failure) || failures.length + 1 === candidates.length) {
        throw combineFailures([...failures, failure]);
      }
      failures.push(failure);
    }
  }
  throw new Error("unreachable: the last candidate returns or throws");
}

async function* streamModel(
  id: string,
  settings: Omit<Parameters<typeof streamText>[0], "prompt">,
  signal: AbortSignal | undefined,
): AsyncGenerator<ModelStreamEvent> {
  // Stops the provider from generating, and billing, when the reader leaves early.
  const reader = new AbortController();
  let text = "";
  try {
    const { stream } = streamText({
      ...settings,
      messages: settings.messages ?? [],
      abortSignal: signal ? AbortSignal.any([signal, reader.signal]) : reader.signal,
      // Errors arrive in the stream too. The default handler logs them, prompt included.
      onError: () => {},
    });
    for await (const part of stream) {
      if (part.type === "text-delta" && part.text) {
        text += part.text;
        yield { type: "delta", text: part.text };
      } else if (part.type === "error") {
        throw part.error;
      } else if (part.type === "abort") {
        throw new ModelError("aborted", "The request was aborted");
      } else if (part.type === "finish") {
        assertAnswered(id, part.finishReason, text);
        yield { type: "done", text, modelId: id, usage: toUsage(part.totalUsage) };
        return;
      }
    }
    throw new ModelError("unavailable", `${id} stopped before finishing`);
  } finally {
    reader.abort();
  }
}

function assertAnswered(id: string, finishReason: FinishReason, text: string) {
  if (finishReason === "content-filter") {
    throw new ModelError("refused", `${id} declined to answer`);
  }
  if (finishReason === "interrupted" || finishReason === "error") {
    throw new ModelError("unavailable", `${id} stopped before finishing`);
  }
  if (!text.trim()) throw new ModelError("unavailable", `${id} returned no text`);
}

/** Tells the model what to fix. This can quote its output, so it goes nowhere else. */
function describeMistake(error: unknown): string {
  const again = "Answer the request again with JSON that fits the schema.";
  if (NoObjectGeneratedError.isInstance(error)) {
    if (error.finishReason === "length") {
      return `Your last answer was cut off because it was too long. ${again} Write less.`;
    }
    const reason = TypeValidationError.isInstance(error.cause) ? error.cause.cause : null;
    if (reason instanceof z.core.$ZodError) {
      return `Your last answer had these problems:\n${z.prettifyError(reason)}\n${again}`;
    }
  }
  return `Your last answer was not valid JSON. ${again}`;
}

const toUsage = (usage: LanguageModelUsage): ModelUsage => ({
  inputTokens: usage.inputTokens ?? 0,
  outputTokens: usage.outputTokens ?? 0,
});
