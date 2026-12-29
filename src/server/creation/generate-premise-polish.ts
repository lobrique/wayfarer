import "server-only";
import {
  generatedPremisePolishSchema,
  type GeneratedPremisePolish,
  type GeneratePremisePolishRequest,
} from "@/contracts";
import type { Db } from "@/db/client";
import type { SessionUserId } from "@/server/auth/gate";
import { getModelProvider, type ModelProvider } from "@/server/model";
import { branchWorldPromptLine } from "./branch-context";
import { premisePolishPrompt } from "./premise-prompts";

export type PremisePolishDeps = { userId: SessionUserId; db: Db };

const premisePolishTask = "premise_polish" as const;

export async function generatePremisePolish(
  request: GeneratePremisePolishRequest,
  provider: ModelProvider = getModelProvider(),
  deps?: PremisePolishDeps,
): Promise<GeneratedPremisePolish> {
  const branchLine =
    deps && request.branchWorld
      ? await branchWorldPromptLine(request.branchWorld, deps.userId, deps.db)
      : null;
  const prompts = premisePolishPrompt(request, branchLine);
  const { object } = await provider.generateObject({
    task: premisePolishTask,
    routing: { usageStop: "saver" },
    system: prompts.system,
    messages: [{ role: "user", content: prompts.user }],
    schema: generatedPremisePolishSchema,
    maxOutputTokens: 400,
  });
  return object;
}

export const premisePolishOutputSchema = generatedPremisePolishSchema;
export type PremisePolishTask = typeof premisePolishTask;
