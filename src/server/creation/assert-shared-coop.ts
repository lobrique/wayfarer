import "server-only";
import type { CreateWorldRequest } from "@/contracts";
import type { SessionUserId } from "@/server/auth/gate";
import { readAuthConfig } from "@/server/auth/config";
import { ApiError } from "@/server/http/api-route";

export function assertSharedCoopRequest(request: CreateWorldRequest, userId: SessionUserId): void {
  const { sharedCoop } = request;
  if (sharedCoop.mode === "partner_libraries") {
    const config = readAuthConfig();
    if (!config?.partnerPasscode) {
      throw new ApiError(
        "invalid_request",
        "Partner library co-op is not available on this deployment.",
      );
    }
    if (userId !== "primary") {
      throw new ApiError(
        "invalid_request",
        "Seed partner library copies from a Primary library session.",
      );
    }
  }
  if (sharedCoop.mode === "pass_and_play" && !sharedCoop.coPlayerName.trim()) {
    throw new ApiError("invalid_request", "Pass-and-play co-op needs a co-player name.");
  }
}
