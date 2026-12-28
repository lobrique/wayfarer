import "server-only";
import { createAnthropic } from "@ai-sdk/anthropic";
import { createGoogle } from "@ai-sdk/google";
import { createGroq } from "@ai-sdk/groq";
import { createXai } from "@ai-sdk/xai";
import type { LanguageModel } from "ai";
import { ModelError } from "../provider";
import type { ModelSlot } from "./slots";

type Env = Readonly<Record<string, string | undefined>>;

interface ProviderConfig {
  keyVariable: string;
  connect: (
    apiKey: string,
    fetch: typeof globalThis.fetch | undefined,
  ) => (id: string) => LanguageModel;
}

const PROVIDERS: Record<string, ProviderConfig> = {
  anthropic: {
    keyVariable: "ANTHROPIC_API_KEY",
    connect: (apiKey, fetch) => createAnthropic({ apiKey, fetch }),
  },
  google: {
    keyVariable: "GEMINI_API_KEY",
    connect: (apiKey, fetch) => createGoogle({ apiKey, fetch }),
  },
  groq: {
    keyVariable: "GROQ_API_KEY",
    connect: (apiKey, fetch) => createGroq({ apiKey, fetch }),
  },
  xai: {
    keyVariable: "XAI_API_KEY",
    // The host xAI documents. The package still defaults to the older api.x.ai.
    connect: (apiKey, fetch) => createXai({ apiKey, fetch, baseURL: "https://api.grok.com/v1" }),
  },
};

export interface ConfiguredModel {
  /** As written in the environment, for example `anthropic/claude-haiku-5-5`. */
  id: string;
  model: LanguageModel;
}

/** The chosen model, then its backup when one is set. */
export type ModelCandidates = readonly [ConfiguredModel, ...ConfiguredModel[]];

const VARIABLES: Record<ModelSlot, { primary: string; backup: string }> = {
  fast: { primary: "FAST_MODEL", backup: "FAST_BACKUP_MODEL" },
  world: { primary: "WORLD_MODEL", backup: "WORLD_BACKUP_MODEL" },
  dialogue: { primary: "DIALOGUE_MODEL", backup: "DIALOGUE_BACKUP_MODEL" },
};

/** Reads every model up front, so a missing setting fails at once and not on the first pivotal scene. */
export function readModelConfig(
  env: Env,
  fetch?: typeof globalThis.fetch,
): Record<ModelSlot, ModelCandidates> {
  const candidates = (slot: ModelSlot): ModelCandidates => {
    const { primary, backup } = VARIABLES[slot];
    const first = readModel(primary, env, fetch);
    if (!first) throw new ModelError("misconfigured", `${primary} is not set`);
    const second = readModel(backup, env, fetch);
    return second ? [first, second] : [first];
  };
  return { fast: candidates("fast"), world: candidates("world"), dialogue: candidates("dialogue") };
}

function readModel(
  variable: string,
  env: Env,
  fetch: typeof globalThis.fetch | undefined,
): ConfiguredModel | null {
  const id = env[variable]?.trim();
  if (!id) return null;
  // Only the first slash separates: Groq ids contain one, as in `groq/openai/gpt-oss-120b`.
  const slash = id.indexOf("/");
  const provider = Object.hasOwn(PROVIDERS, id.slice(0, slash))
    ? PROVIDERS[id.slice(0, slash)]
    : undefined;
  const modelId = id.slice(slash + 1);
  if (!provider || !modelId) {
    const names = Object.keys(PROVIDERS).join(", ");
    throw new ModelError(
      "misconfigured",
      `${variable} must look like provider/model-id, where provider is one of: ${names}`,
    );
  }
  const apiKey = env[provider.keyVariable]?.trim();
  if (!apiKey) {
    throw new ModelError("misconfigured", `${variable} needs ${provider.keyVariable}`);
  }
  return { id, model: provider.connect(apiKey, fetch)(modelId) };
}
