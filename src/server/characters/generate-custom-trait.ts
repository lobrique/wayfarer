import "server-only";
import {
  generatedCustomTraitSchema,
  rollTagSchema,
  type GeneratedCustomTrait,
  type GenerateCustomTraitRequest,
  type TraitType,
} from "@/contracts";
import { getModelProvider, type ModelProvider } from "@/server/model";

const customTraitTask = "custom_trait" as const;

const system = `You invent fictional role-playing traits for a text adventure. Names are short (1–3 words), original, and safe for a public portfolio demo. Each trait lists 1–3 roll tags from exactly this set: ${rollTagSchema.options.join(", ")}. npcReaction is one sentence on how others respond. downside is one sentence on narrative trouble it causes. Return JSON only.`;

function userPrompt(request: GenerateCustomTraitRequest, type: TraitType): string {
  const lines = [
    `World preset: ${request.preset}`,
    `Trait type: ${type} (${type === "strength" ? "+2" : "−2"} modifier)`,
  ];
  if (request.hint) lines.push(`Player hint: ${request.hint}`);
  return lines.join("\n");
}

/** Cheap fast model path; routing ignores the world's usage tier. */
export async function generateCustomTrait(
  request: GenerateCustomTraitRequest,
  provider: ModelProvider = getModelProvider(),
): Promise<GeneratedCustomTrait> {
  const { object } = await provider.generateObject({
    task: customTraitTask,
    routing: { usageStop: "saver" },
    system,
    messages: [{ role: "user", content: userPrompt(request, request.type) }],
    schema: generatedCustomTraitSchema,
    maxOutputTokens: 300,
  });
  return object;
}

/** For tests and the fake provider contract. */
export const customTraitOutputSchema = generatedCustomTraitSchema;
export type CustomTraitTask = typeof customTraitTask;
