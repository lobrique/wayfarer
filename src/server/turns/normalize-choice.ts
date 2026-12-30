import type { Choice, GeneratedChoice } from "@/contracts";

export function choiceFromGenerated(id: string, generated: GeneratedChoice): Choice {
  const riskReason = generated.riskReason.trim();
  return {
    id,
    text: generated.text,
    isRisky: generated.isRisky,
    ...(riskReason ? { riskReason } : {}),
  };
}
