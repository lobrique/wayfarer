import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { IllustrationBrief } from "@/contracts";
import { illustrationLocalDir, illustrationPublicBaseUrl, illustrationStorageMode } from "./config";

export type StoredIllustration = {
  assetUrl: string;
  contentType: string;
};

/** Persists PNG/WebP bytes and returns the URL play will load. */
export async function storeIllustrationAsset(input: {
  worldId: string;
  jobId: string;
  beatId: string;
  brief: IllustrationBrief;
  bytes: Uint8Array;
  contentType: string;
  env?: NodeJS.ProcessEnv;
}): Promise<StoredIllustration> {
  const env = input.env ?? process.env;
  const mode = illustrationStorageMode(env);
  if (mode === "vercel_blob") {
    return storeOnVercelBlob(input, env);
  }
  return storeOnLocalDisk(input, env);
}

async function storeOnLocalDisk(
  input: {
    worldId: string;
    jobId: string;
    beatId: string;
    bytes: Uint8Array;
    contentType: string;
  },
  env: NodeJS.ProcessEnv,
): Promise<StoredIllustration> {
  const root = illustrationLocalDir(env);
  const ext = input.contentType.includes("png") ? "png" : "webp";
  const rel = join(input.worldId, `${input.jobId}.${ext}`);
  const abs = join(root, rel);
  await mkdir(join(root, input.worldId), { recursive: true });
  await writeFile(abs, input.bytes);

  const base = illustrationPublicBaseUrl(env);
  const assetUrl = `${base}/api/illustrations/assets/${input.worldId}/${input.jobId}.${ext}`;
  return { assetUrl, contentType: input.contentType };
}

async function storeOnVercelBlob(
  input: {
    worldId: string;
    jobId: string;
    beatId: string;
    brief: IllustrationBrief;
    bytes: Uint8Array;
    contentType: string;
  },
  env: NodeJS.ProcessEnv,
): Promise<StoredIllustration> {
  const token = env.BLOB_READ_WRITE_TOKEN?.trim();
  if (!token) {
    throw new Error("BLOB_READ_WRITE_TOKEN is required for vercel_blob illustration storage.");
  }
  const ext = input.contentType.includes("png") ? "png" : "webp";
  const pathname = `illustrations/${input.worldId}/${input.beatId}-${input.jobId}.${ext}`;
  const { put } = await import("@vercel/blob");
  const blob = await put(pathname, Buffer.from(input.bytes), {
    access: "public",
    contentType: input.contentType,
    token,
  });
  return { assetUrl: blob.url, contentType: input.contentType };
}

/** Resolves a previously stored local file for the assets route. */
export function localIllustrationAssetPath(
  worldId: string,
  filename: string,
  env: NodeJS.ProcessEnv = process.env,
): string {
  return join(illustrationLocalDir(env), worldId, filename);
}
