import type { IllustrationImageAdapter } from "./types";
import { createComfyHttpAdapter } from "./comfy-http";
import { httpStubIllustrationAdapter } from "./http-stub";

export function resolveIllustrationAdapter(
  env: NodeJS.ProcessEnv = process.env,
): IllustrationImageAdapter {
  const choice = env.WAYFARER_ILLUSTRATION_ADAPTER?.trim() || "http_stub";
  switch (choice) {
    case "http_stub":
      return httpStubIllustrationAdapter;
    case "comfy_http":
      return createComfyHttpAdapter(env);
    default:
      throw new Error(
        `Unknown WAYFARER_ILLUSTRATION_ADAPTER="${choice}" (expected http_stub or comfy_http).`,
      );
  }
}
