import "server-only";
import { createFakeModelProvider } from "./fake";
import { ModelError, type ModelProvider } from "./provider";

export * from "./provider";

/**
 * The provider for this process. Slice 2 returns its router here in place of the
 * throw. The fake is opt-in in production so a missing setting cannot quietly
 * serve canned stories.
 */
export function getModelProvider(env: NodeJS.ProcessEnv = process.env): ModelProvider {
  const kind = env.MODEL_PROVIDER || (env.NODE_ENV === "production" ? "router" : "fake");
  if (kind === "fake") return createFakeModelProvider();
  throw new ModelError("misconfigured", `MODEL_PROVIDER "${kind}" is not available`);
}
