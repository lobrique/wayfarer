import "server-only";
import {
  generatedTonePreviewSchema,
  type GeneratedTonePreview,
  type GenerateTonePreviewRequest,
} from "@/contracts";
import { getModelProvider, type ModelProvider } from "@/server/model";

const tonePreviewTask = "tone_preview" as const;

const system = `You write short fiction samples for a text adventure's tone picker.
Use second person ("You..."). Write exactly two short paragraphs (4–6 sentences total).
Match the requested tone without naming it. No choices, titles, or meta commentary.
Safe for a public portfolio demo. Return JSON only.`;

function userPrompt(request: GenerateTonePreviewRequest): string {
  return [`World preset: ${request.preset}`, `Tone to demonstrate: ${request.tone}`].join("\n");
}

/** Cheap fast model path; routing ignores the world's usage tier. */
export async function generateTonePreview(
  request: GenerateTonePreviewRequest,
  provider: ModelProvider = getModelProvider(),
): Promise<GeneratedTonePreview> {
  const { object } = await provider.generateObject({
    task: tonePreviewTask,
    routing: { usageStop: "saver" },
    system,
    messages: [{ role: "user", content: userPrompt(request) }],
    schema: generatedTonePreviewSchema,
    maxOutputTokens: 280,
  });
  return object;
}

export const tonePreviewOutputSchema = generatedTonePreviewSchema;
export type TonePreviewTask = typeof tonePreviewTask;
