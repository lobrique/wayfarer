import "server-only";
import {
  generatedPremisePreviewSchema,
  premiseOptionSchema,
  type GeneratedPremisePreview,
  type GeneratePremisePreviewRequest,
  type PremiseOption,
  type PremisePreviewStreamEvent,
} from "@/contracts";
import type { Db } from "@/db/client";
import type { SessionUserId } from "@/server/auth/gate";
import { getModelProvider, type ModelProvider } from "@/server/model";
import { branchWorldPromptLine } from "./branch-context";
import { pickDistinctPremiseHooks } from "./premise-hook-pick";
import { premisePreviewPrompt } from "./premise-prompts";

export type PremisePreviewDeps = { userId: SessionUserId; db: Db };

const premisePreviewTask = "premise_preview" as const;

/** Cheap fast model path; does not draw from the world's model-usage budget. */
export async function generatePremisePreview(
  request: GeneratePremisePreviewRequest,
  provider: ModelProvider = getModelProvider(),
  deps?: PremisePreviewDeps,
): Promise<GeneratedPremisePreview> {
  if (request.variant === "triple") {
    const preview = await generatePremisePreviewTriple(request, provider, deps);
    return preview;
  }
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
    maxOutputTokens: 320,
  });
  return object;
}

export type PremiseTripleProgress = Extract<
  PremisePreviewStreamEvent,
  { phase: "drafting" | "option" }
>;

/** Three sequential model calls so each option_index event matches real progress. */
export async function generatePremisePreviewTriple(
  request: GeneratePremisePreviewRequest,
  provider: ModelProvider = getModelProvider(),
  deps?: PremisePreviewDeps,
  onProgress?: (event: PremiseTripleProgress) => void,
): Promise<Extract<GeneratedPremisePreview, { variant: "triple" }>> {
  const branchLine =
    deps && request.branchWorld
      ? await branchWorldPromptLine(request.branchWorld, deps.userId, deps.db)
      : null;
  const hookTypes = pickDistinctPremiseHooks(request.seed, 3);
  const options: PremiseOption[] = [];
  for (let optionIndex = 0; optionIndex < 3; optionIndex++) {
    const hookType = hookTypes[optionIndex]!;
    onProgress?.({ phase: "drafting", option_index: optionIndex });
    const prompts = premisePreviewPrompt(request, branchLine, {
      optionIndex,
      hookType,
      takenHookTypes: hookTypes.slice(0, optionIndex),
    });
    const { object } = await provider.generateObject({
      task: premisePreviewTask,
      routing: { usageStop: "saver" },
      system: prompts.system,
      messages: [{ role: "user", content: prompts.user }],
      schema: premiseOptionSchema,
      maxOutputTokens: 280,
    });
    const option = premiseOptionSchema.parse({ ...object, hookType });
    options.push(option);
    onProgress?.({ phase: "option", option_index: optionIndex, option });
  }
  return { variant: "triple", options };
}

export const premisePreviewOutputSchema = generatedPremisePreviewSchema;
export type PremisePreviewTask = typeof premisePreviewTask;
