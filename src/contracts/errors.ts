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
  /** Every model that could answer has used up its limit. See `retryAt`. */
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
  /** When a `model_rate_limited` request can work again, if the provider says. */
  retryAt: z.iso.datetime().optional(),
});
export type ApiErrorBody = z.infer<typeof apiErrorSchema>;

export const apiErrorResponseSchema = z.object({ error: apiErrorSchema });
export type ApiErrorResponse = z.infer<typeof apiErrorResponseSchema>;
