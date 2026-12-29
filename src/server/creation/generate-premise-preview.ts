import "server-only";
import {
  generatedPremisePreviewSchema,
  type GeneratedPremisePreview,
  type GeneratePremisePreviewRequest,
} from "@/contracts";
import { getModelProvider, type ModelProvider } from "@/server/model";
import { premisePreviewPrompt } from "./premise-prompts";

const premisePreviewTask = "premise_preview" as const;

/** Cheap fast model path; does not draw from the world's model-usage budget. */
export async function generatePremisePreview(
  request: GeneratePremisePreviewRequest,
  provider: ModelProvider = getModelProvider(),
): Promise<GeneratedPremisePreview> {
  const prompts = premisePreviewPrompt(request);
  const { object } = await provider.generateObject({
    task: premisePreviewTask,
    routing: { usageStop: "saver" },
    system: prompts.system,
    messages: [{ role: "user", content: prompts.user }],
    schema: generatedPremisePreviewSchema,
    maxOutputTokens: request.variant === "triple" ? 720 : 320,
  });
  return object;
}

export const premisePreviewOutputSchema = generatedPremisePreviewSchema;
export type PremisePreviewTask = typeof premisePreviewTask;
