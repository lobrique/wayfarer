import type { GeneratedIllustration, IllustrationImageAdapter } from "./types";

const DEFAULT_TIMEOUT_MS = 120_000;

/**
 * Minimal ComfyUI HTTP bridge: POST JSON to `WAYFARER_COMFY_GENERATE_URL` and expect
 * `{ imageBase64: string, contentType?: string }` in return. Your home 3080 box runs
 * Comfy with a small wrapper route or custom node that exposes this shape.
 */
export function createComfyHttpAdapter(
  env: NodeJS.ProcessEnv = process.env,
): IllustrationImageAdapter {
  const url = env.WAYFARER_COMFY_GENERATE_URL?.trim();
  if (!url) {
    throw new Error("WAYFARER_COMFY_GENERATE_URL is required for the comfy_http adapter.");
  }
  const timeoutMs = Number(env.WAYFARER_COMFY_TIMEOUT_MS ?? DEFAULT_TIMEOUT_MS);

  return {
    id: "comfy_http",
    async generate({ brief, prompt }) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const response = await fetch(url, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            prompt,
            beatType: brief.beatType,
            framing: brief.framing,
            stylePreset: brief.stylePreset,
          }),
          signal: controller.signal,
        });
        if (!response.ok) {
          const body = await response.text().catch(() => "");
          throw new Error(`Comfy generate failed (${response.status}): ${body.slice(0, 400)}`);
        }
        const payload = (await response.json()) as {
          imageBase64?: string;
          contentType?: string;
        };
        if (!payload.imageBase64) {
          throw new Error("Comfy generate response missing imageBase64.");
        }
        const bytes = Uint8Array.from(Buffer.from(payload.imageBase64, "base64"));
        return {
          bytes,
          contentType: payload.contentType ?? "image/png",
        } satisfies GeneratedIllustration;
      } finally {
        clearTimeout(timer);
      }
    },
  };
}
