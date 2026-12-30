# Illustration worker (home GPU / dev)

Beat illustrations are enqueued in Postgres when world creation runs and `WAYFARER_ILLUSTRATIONS_ENABLED=true` (or the world has `illustrations_enabled`). A **separate worker process** claims jobs, renders an image, uploads it, and sets `asset_url` so play can swap the pixel banner for the artwork.

The Next.js app does **not** render images on Vercel. Run the worker on a machine with a GPU (for example an RTX 3080 at home) or use the `http_stub` adapter locally for placeholder PNGs.

## Quick start (dev, no GPU)

```bash
# .env.local
WAYFARER_ILLUSTRATIONS_ENABLED=true
WAYFARER_ILLUSTRATION_ADAPTER=http_stub
WAYFARER_ILLUSTRATION_PUBLIC_BASE_URL=http://127.0.0.1:3000

pnpm dev                    # terminal 1
pnpm illustration:worker    # terminal 2
```

Create a world with illustrations on. Jobs stay `pending` until the worker runs; play polls `GET /api/worlds/:worldId/illustrations/:beatId` until `status` is `ready` and `assetUrl` is set.

Local files are written under `.data/illustrations/` and served at `GET /api/illustrations/assets/:worldId/:jobId.png`.

## Environment variables

| Variable                                | Purpose                                                                                     |
| --------------------------------------- | ------------------------------------------------------------------------------------------- |
| `WAYFARER_ILLUSTRATIONS_ENABLED`        | `true` to enqueue jobs in dev without per-world flag                                        |
| `WAYFARER_ILLUSTRATION_ADAPTER`         | `http_stub` (default) or `comfy_http`                                                       |
| `WAYFARER_ILLUSTRATION_PUBLIC_BASE_URL` | Base URL embedded in `asset_url` for local disk storage (include scheme, no trailing slash) |
| `WAYFARER_ILLUSTRATION_LOCAL_DIR`       | Default `.data/illustrations`                                                               |
| `WAYFARER_ILLUSTRATION_POLL_MS`         | Worker idle poll interval (default `3000`)                                                  |
| `WAYFARER_COMFY_GENERATE_URL`           | POST endpoint for Comfy wrapper (required when adapter is `comfy_http`)                     |
| `WAYFARER_COMFY_TIMEOUT_MS`             | Comfy request timeout (default `120000`)                                                    |
| `BLOB_READ_WRITE_TOKEN`                 | When set, uploads go to Vercel Blob instead of local disk                                   |

`DATABASE_URL` must match the app so the worker sees the same `illustration_jobs` rows.

## Home box (RTX 3080) with ComfyUI

1. Install [ComfyUI](https://github.com/comfyanonymous/ComfyUI) on the GPU machine and load a portrait-friendly checkpoint.
2. Expose a small HTTP handler that accepts JSON `{ prompt, beatType, framing, stylePreset }` and returns `{ imageBase64, contentType? }`. This can be a FastAPI/Express sidecar that drives Comfy’s API or a custom node.
3. Optional: put the box on [Tailscale](https://tailscale.com) and use the Tailscale IP or MagicDNS name in URLs (never expose Comfy raw to the public internet).
4. On the worker machine:

```bash
export DATABASE_URL=postgres://...   # same Neon DB as production or staging
export WAYFARER_ILLUSTRATION_ADAPTER=comfy_http
export WAYFARER_COMFY_GENERATE_URL=http://100.x.x.x:8787/generate
export BLOB_READ_WRITE_TOKEN=...     # recommended in production
pnpm illustration:worker
```

The worker loop lives in `scripts/illustration-worker.ts` and calls `runIllustrationConsumerOnce` from `src/server/illustration/consumer.ts`.

## Job lifecycle

1. **pending** — inserted at enqueue with `brief` JSON and `brief_hash`.
2. **running** — worker claimed the row.
3. **ready** — `asset_url` set; play shows the image.
4. **failed** — `error` set; play keeps the pixel banner.

## Comfy HTTP contract

`POST WAYFARER_COMFY_GENERATE_URL` with `Content-Type: application/json`:

```json
{
  "prompt": "Soft storybook illustration…",
  "beatType": "world_intro",
  "framing": "wide_establishing",
  "stylePreset": "storybook_soft"
}
```

Response:

```json
{
  "imageBase64": "<base64-encoded PNG or WebP>",
  "contentType": "image/png"
}
```

Prompt text is built from the stored brief in `src/server/illustration/prompt.ts`.

## Production notes

- Run one or more worker processes; each claims a single pending job per tick (safe for a single consumer; scale by running multiple workers on the same DB).
- Prefer **Vercel Blob** (`BLOB_READ_WRITE_TOKEN`) so `asset_url` is a stable HTTPS URL.
- Keep `WAYFARER_ILLUSTRATIONS_ENABLED` off on Vercel unless you intentionally enqueue from production create flows.
