import "server-only";
import {
  generatedPremisePreviewSchema,
  type GeneratedPremisePreview,
  type GeneratePremisePreviewRequest,
} from "@/contracts";
import type { Db } from "@/db/client";
import type { SessionUserId } from "@/server/auth/gate";
import { getModelProvider, type ModelProvider } from "@/server/model";
import { branchWorldPromptLine } from "./branch-context";
import { premisePreviewPrompt } from "./premise-prompts";

export type PremisePreviewDeps = { userId: SessionUserId; db: Db };

const premisePreviewTask = "premise_preview" as const;

/** Cheap fast model path; does not draw from the world's model-usage budget. */
export async function generatePremisePreview(
  request: GeneratePremisePreviewRequest,
  provider: ModelProvider = getModelProvider(),
  deps?: PremisePreviewDeps,
): Promise<GeneratedPremisePreview> {
  const branchLine =
    deps && request.branchWorld
      ? await branchWorldPromptLine(request.branchWorld, deps.userId, deps.db)
      : null;
  const prompts = premisePreviewPrompt(request, branchLine);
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
