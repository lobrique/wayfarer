import "server-only";
import { createFakeModelProvider } from "./fake";
import { ModelError, type ModelProvider } from "./provider";
import { createModelRouter, createOllamaModelProvider, type OllamaAdapterOptions } from "./router";

export * from "./provider";
export { unloadOllamaModel } from "./router";

/**
 * The provider for this process. The fake is opt-in in production so a missing
 * setting cannot quietly serve canned stories. `ollama` talks to a local server
 * and is never the default.
 */
export function getModelProvider(
  env: NodeJS.ProcessEnv = process.env,
  options?: OllamaAdapterOptions,
): ModelProvider {
  const kind = env.MODEL_PROVIDER || (env.NODE_ENV === "production" ? "router" : "fake");
  if (kind === "fake") return createFakeModelProvider();
  if (kind === "router") return createModelRouter(env);
  if (kind === "ollama") return createOllamaModelProvider(env, options);
  throw new ModelError(
    "misconfigured",
    `MODEL_PROVIDER must be "router", "ollama" or "fake", not "${kind}"`,
  );
}
