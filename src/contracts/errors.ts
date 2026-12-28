import { z } from "zod";

export const apiErrorCodeSchema = z.enum([
  "unauthorized",
  "invalid_request",
  "not_found",
  /** The client acted on a turn that is no longer the latest. Reload and try again. */
  "stale_turn",
  /** The text being saved was based on a version that has since been replaced. */
  "edit_conflict",
  "world_ended",
  "model_rate_limited",
  "model_unavailable",
  "internal",
]);
export type ApiErrorCode = z.infer<typeof apiErrorCodeSchema>;

export const apiErrorSchema = z.object({
  code: apiErrorCodeSchema,
  /** Safe to show to the player. */
  message: z.string(),
  retryable: z.boolean(),
});
export type ApiErrorBody = z.infer<typeof apiErrorSchema>;

export const apiErrorResponseSchema = z.object({ error: apiErrorSchema });
export type ApiErrorResponse = z.infer<typeof apiErrorResponseSchema>;
