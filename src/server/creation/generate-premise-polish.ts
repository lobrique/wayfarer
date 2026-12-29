import "server-only";
import {
  generatedPremisePolishSchema,
  type GeneratedPremisePolish,
  type GeneratePremisePolishRequest,
} from "@/contracts";
import { getModelProvider, type ModelProvider } from "@/server/model";
import { premisePolishPrompt } from "./premise-prompts";

const premisePolishTask = "premise_polish" as const;

export async function generatePremisePolish(
  request: GeneratePremisePolishRequest,
  provider: ModelProvider = getModelProvider(),
): Promise<GeneratedPremisePolish> {
  const prompts = premisePolishPrompt(request);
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
