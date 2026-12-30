import type { IllustrationBrief } from "@/contracts";
import { illustrationPromptFromBrief } from "../prompt";
import type { GeneratedIllustration, IllustrationImageAdapter } from "./types";

/**
 * Dev-friendly adapter: renders a labeled placeholder PNG (no GPU). Use when
 * `WAYFARER_ILLUSTRATION_ADAPTER=http_stub` or Comfy is unreachable.
 */
export const httpStubIllustrationAdapter: IllustrationImageAdapter = {
  id: "http_stub",
  async generate(input) {
    return renderPlaceholderPng(input.brief, input.prompt);
  },
};

async function renderPlaceholderPng(
  brief: IllustrationBrief,
  prompt: string,
): Promise<GeneratedIllustration> {
  const sharp = (await import("sharp")).default;
  const width = brief.framing === "wide_establishing" ? 960 : 640;
  const height = brief.framing === "wide_establishing" ? 600 : 800;
  const lines = [`Beat: ${brief.beatType}`, prompt.slice(0, 220)];
  const svg = `
    <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <rect width="100%" height="100%" fill="#1a1625"/>
      <rect x="24" y="24" width="${width - 48}" height="${height - 48}" rx="16" fill="#2d2640" stroke="#6b5b95" stroke-width="2"/>
      ${lines
        .map(
          (line, index) =>
            `<text x="48" y="${80 + index * 36}" fill="#e8e0f0" font-family="ui-sans-serif, system-ui" font-size="22">${escapeXml(line)}</text>`,
        )
        .join("")}
    </svg>`;
  const bytes = await sharp(Buffer.from(svg)).png().toBuffer();
  return { bytes: new Uint8Array(bytes), contentType: "image/png" };
}

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

/** Convenience for callers that only have a brief. */
export function stubPrompt(brief: IllustrationBrief): string {
  return illustrationPromptFromBrief(brief);
}
