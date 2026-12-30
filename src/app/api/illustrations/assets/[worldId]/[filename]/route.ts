import { readFile } from "node:fs/promises";
import { apiRoute, ApiError } from "@/server/http/api-route";
import { localIllustrationAssetPath } from "@/server/illustration/storage/store";
import { requireOwnedWorld } from "@/server/world-data/load";

/** Serves files written by the illustration worker when using local disk storage. */
export const GET = apiRoute<{ worldId: string; filename: string }>(
  async (_request, { worldId, filename }, session) => {
    if (!isSafeSegment(worldId) || !isSafeFilename(filename)) {
      throw new ApiError("not_found", "Not found.");
    }
    await requireOwnedWorld(worldId, session.userId);
    const path = localIllustrationAssetPath(worldId, filename);
    try {
      const bytes = await readFile(path);
      const contentType = filename.endsWith(".png")
        ? "image/png"
        : filename.endsWith(".webp")
          ? "image/webp"
          : "application/octet-stream";
      return new Response(bytes, {
        headers: {
          "content-type": contentType,
          "cache-control": "public, max-age=31536000, immutable",
        },
      });
    } catch {
      throw new ApiError("not_found", "Not found.");
    }
  },
);

function isSafeSegment(value: string): boolean {
  return /^[0-9a-f-]{36}$/i.test(value);
}

function isSafeFilename(value: string): boolean {
  return /^[0-9a-f-]{36}\.(png|webp)$/i.test(value);
}
