import "server-only";
import { createFakeModelProvider } from "./fake";
import { ModelError, type ModelProvider } from "./provider";
import { createModelRouter } from "./router";

export * from "./provider";

/**
 * The provider for this process. The fake is opt-in in production so a missing
 * setting cannot quietly serve canned stories.
 */
export function getModelProvider(env: NodeJS.ProcessEnv = process.env): ModelProvider {
  const kind = env.MODEL_PROVIDER || (env.NODE_ENV === "production" ? "router" : "fake");
  if (kind === "fake") return createFakeModelProvider();
  if (kind === "router") return createModelRouter(env);
  throw new ModelError("misconfigured", `MODEL_PROVIDER must be "router" or "fake", not "${kind}"`);
}
