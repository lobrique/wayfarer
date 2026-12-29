import "server-only";
import type { NextRequest } from "next/server";
import type { z } from "zod";
import type { ApiErrorBody, ApiErrorCode, ApiErrorResponse } from "@/contracts";
import { readAuthConfig } from "@/server/auth/config";
import { readSession, SESSION_COOKIE, type Session } from "@/server/auth/session";
import { ModelError } from "@/server/model/provider";

const STATUS: Record<ApiErrorCode, number> = {
  unauthorized: 401,
  invalid_request: 400,
  not_found: 404,
  stale_turn: 409,
  edit_conflict: 409,
  world_ended: 409,
  model_rate_limited: 503,
  model_unavailable: 503,
  internal: 500,
};

/** Throw from a route handler to send a specific error. The message is shown to the player. */
export class ApiError extends Error {
  override readonly name = "ApiError";

  constructor(
    readonly code: ApiErrorCode,
    message: string,
    readonly retryable = false,
  ) {
    super(message);
  }
}

/** Turns any thrown value into a body that is safe to send. Unexpected errors are logged, not shown. */
export function toApiErrorBody(error: unknown): ApiErrorBody {
  if (error instanceof ApiError) {
    return { code: error.code, message: error.message, retryable: error.retryable };
  }
  console.error(error);
  if (error instanceof ModelError) {
    if (error.code === "rate_limited") {
      return {
        code: "model_rate_limited",
        message: `The storyteller has reached its limit. ${describeWait(error.retryAt)}`,
        retryable: true,
        retryAt: error.retryAt?.toISOString(),
      };
    }
    const retryable = error.code !== "misconfigured";
    if (
      process.env.NODE_ENV !== "production" &&
      (error.code === "misconfigured" || error.code === "unavailable")
    ) {
      return { code: "model_unavailable", message: error.message, retryable };
    }
    return {
      code: "model_unavailable",
      message: "The storyteller could not answer. Try again.",
      retryable,
    };
  }
  return { code: "internal", message: "Something went wrong. Try again.", retryable: true };
}

function describeWait(retryAt: Date | undefined): string {
  if (!retryAt) return "Try again later.";
  const minutes = Math.ceil((retryAt.getTime() - Date.now()) / 60_000);
  if (minutes <= 1) return "Try again in a minute.";
  if (minutes < 60) return `Try again in ${minutes} minutes.`;
  const hours = Math.ceil(minutes / 60);
  return `Try again in about ${hours} ${hours === 1 ? "hour" : "hours"}.`;
}

function errorResponse(error: unknown): Response {
  const body = toApiErrorBody(error);
  return Response.json({ error: body } satisfies ApiErrorResponse, { status: STATUS[body.code] });
}

/**
 * Wraps every route handler except /api/unlock. It checks the session again, so
 * a route stays closed even if the proxy is bypassed, and gives errors one shape.
 */
export function apiRoute<Params = Record<string, never>>(
  handler: (request: NextRequest, params: Params, session: Session) => Promise<Response>,
) {
  return async (request: NextRequest, context: { params: Promise<Params> }): Promise<Response> => {
    try {
      const token = request.cookies.get(SESSION_COOKIE)?.value;
      const session = await readSession(readAuthConfig(), token);
      if (!session) throw new ApiError("unauthorized", "Enter your passcode first.");
      return await handler(request, await context.params, session);
    } catch (error) {
      return errorResponse(error);
    }
  };
}

/** Parses a JSON body, or throws `invalid_request`. */
export async function readJson<Schema extends z.ZodType>(
  request: Request,
  schema: Schema,
): Promise<z.output<Schema>> {
  const body: unknown = await request.json().catch(() => undefined);
  const parsed = schema.safeParse(body);
  if (parsed.success) return parsed.data;
  const issue = parsed.error.issues[0];
  const field = issue?.path.join(".");
  throw new ApiError(
    "invalid_request",
    field ? `${field}: ${issue?.message}` : "The request was not valid.",
  );
}
