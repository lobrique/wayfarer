import "server-only";
import { ApiError } from "@/server/http/api-route";

export const WORLDS_USER_TITLE_UNIQUE = "worlds_user_title_active_unique";

const DUPLICATE_TITLE_MESSAGE =
  "You already have a world with this title. Pick another, or rename the old one first.";

export function assertPgUniqueViolation(
  error: unknown,
  constraint: string,
  onMatch: () => never,
): void {
  const cause =
    error !== null && typeof error === "object" && "cause" in error ? error.cause : error;
  if (
    cause === null ||
    typeof cause !== "object" ||
    (cause as { code?: string }).code !== "23505"
  ) {
    return;
  }
  const name =
    (cause as { constraint_name?: string }).constraint_name ??
    (cause as { constraint?: string }).constraint;
  if (name === constraint) onMatch();
}

export function duplicateTitleError(): ApiError {
  return new ApiError("invalid_request", DUPLICATE_TITLE_MESSAGE);
}
