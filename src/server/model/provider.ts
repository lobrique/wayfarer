import "server-only";
import type { z } from "zod";
import type { ModelUsageStop } from "@/contracts";

/**
 * What a call is for. With the routing hints, this decides which model runs.
 *
 * | Task            | Method           | Output contract                      |
 * | --------------- | ---------------- | ------------------------------------ |
 * | `world_bible`   | `generateObject` | `generatedWorldSchema`               |
 * | `action_check`  | `generateObject` | `actionCheckSchema`                  |
 * | `scene_outcome` | `generateObject` | `sceneOutcomeSchema`                 |
 * | `narration`     | `streamText`     | prose                                |
 * | `summary`       | `generateText`   | prose, replaces the rolling summary  |
 * | `library_teaser`| `generateText`   | one-line library card hook           |
 * | `play_recap`    | `generateText`   | short stale-reopen recap for play    |
 * | `custom_trait`  | `generateObject` | `generatedCustomTraitSchema` (free)  |
 * | `tone_preview`  | `generateObject` | `generatedTonePreviewSchema` (free)    |
 * | `premise_preview` | `generateObject` | `generatedPremisePreviewSchema` (free) |
 * | `premise_polish`  | `generateObject` | `generatedPremisePolishSchema` (free)  |
 */
export type ModelTask =
  | "world_bible"
  | "action_check"
  | "scene_outcome"
  | "narration"
  | "summary"
  | "library_teaser"
  | "play_recap"
  | "custom_trait"
  | "tone_preview"
  | "premise_preview"
  | "premise_polish";

/**
 * Callers describe the situation and never name a model. The router turns this
 * into FAST_MODEL, WORLD_MODEL or DIALOGUE_MODEL.
 */
export interface ModelRouting {
  /** From the world's model_usage_stop (or a one-turn override in play). */
  usageStop: ModelUsageStop;
  /** The player tapped "Deep Scene" for this turn. */
  deepScene?: boolean;
  /** From the action check. */
  sceneKind?: "exploration" | "dialogue" | "action";
  isPivotal?: boolean;
}

export interface ModelMessage {
  role: "user" | "assistant";
  content: string;
}

export interface ModelRequest {
  task: ModelTask;
  routing: ModelRouting;
  system: string;
  messages: ModelMessage[];
  maxOutputTokens?: number;
  signal?: AbortSignal;
}

export interface ModelObjectRequest<Schema extends z.ZodType> extends ModelRequest {
  /** Must convert with `z.toJSONSchema`, so no transforms. */
  schema: Schema;
}

export interface ModelUsage {
  inputTokens: number;
  outputTokens: number;
}

export interface ModelTextResult {
  text: string;
  /** The model that actually answered, after any fallback. Save it in `scenes.model_used`. */
  modelId: string;
  usage: ModelUsage;
}

export interface ModelObjectResult<T> {
  object: T;
  modelId: string;
  usage: ModelUsage;
}

/** Zero or more `delta` and `reset` events, then exactly one `done`. Failures throw `ModelError`. */
export type ModelStreamEvent =
  | { type: "delta"; text: string }
  /** A backup model is starting over: drop the text received so far. */
  | { type: "reset" }
  | ({ type: "done" } & ModelTextResult);

export interface ModelProvider {
  generateText(request: ModelRequest): Promise<ModelTextResult>;

  /**
   * Returns output already validated against `schema`. The provider retries once
   * on malformed output, then throws `ModelError("invalid_output")`, so callers
   * do not add their own retry.
   */
  generateObject<Schema extends z.ZodType>(
    request: ModelObjectRequest<Schema>,
  ): Promise<ModelObjectResult<z.output<Schema>>>;

  streamText(request: ModelRequest): AsyncIterable<ModelStreamEvent>;
}

export type ModelErrorCode =
  /** 429 from the chosen model and from its backup, if it has one. See `retryAt`. */
  | "rate_limited"
  /** Too busy (503 or 529), and the backup could not answer either. */
  | "overloaded"
  /** Still malformed after the retry. */
  | "invalid_output"
  /** The model declined to answer. */
  | "refused"
  | "unavailable"
  /** Missing key or model id. */
  | "misconfigured"
  /** The caller's `signal` fired. */
  | "aborted";

export class ModelError extends Error {
  override readonly name = "ModelError";
  /** When a `rate_limited` request can work again, if the provider says. */
  readonly retryAt?: Date;

  constructor(
    readonly code: ModelErrorCode,
    message: string,
    options?: ErrorOptions & { retryAt?: Date },
  ) {
    super(message, options);
    this.retryAt = options?.retryAt;
  }
}
