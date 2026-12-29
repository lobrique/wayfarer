import { z } from "zod";

export const generateTonePreviewRequestSchema = z.object({
  /** World template for context; may be omitted for custom worlds. */
  preset: z.string().trim().min(1),
  /** Preset label or the player's own tone line (max 200). */
  tone: z.string().trim().min(1).max(200),
});
export type GenerateTonePreviewRequest = z.infer<typeof generateTonePreviewRequestSchema>;

/** Two short paragraphs in second person, demonstrating the requested tone. */
export const generatedTonePreviewSchema = z.object({
  sample: z.string().trim().min(1).max(600),
});
export type GeneratedTonePreview = z.infer<typeof generatedTonePreviewSchema>;
