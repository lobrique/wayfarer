# Wayfarer

A private, single-user PWA for second-person interactive stories. Next.js on Vercel, Postgres on Neon.

This repo is public. Never commit keys, real passcodes or connection strings, and never add a default for them.

Its full history is public too, so nothing private or personal goes in code, fixtures, screenshots, commits or PR text. That includes real stories, real people's details, personal emails, private links and internal file paths. Invent all sample data. If a secret is pushed, revoke it first and tell the coordinator: deleting it in a later commit does not remove it.

## Commands

| Command                                      | What it does                                                                                                |
| -------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `pnpm dev`                                   | Dev server. Needs `WAYFARER_PASSCODE` and `SESSION_SECRET` in `.env.local`.                                 |
| `pnpm db:seed`                               | Adds the sample world, replacing an earlier copy. Stop `pnpm dev` first if you use the in-process database. |
| `pnpm sync`                                  | After `git pull`: `pnpm install` then `pnpm db:migrate`.                                                    |
| `pnpm db:migrate`                            | Applies migrations. The in-process database migrates itself.                                                |
| `pnpm db:migrate:deploy`                     | What `vercel-build` runs before `next build`. Skips previews unless `MIGRATE_PREVIEW=true`.                 |
| `pnpm db:generate --name <change>`           | Writes a migration after a change to `src/db/schema.ts`.                                                    |
| `pnpm typecheck`, `pnpm lint`, `pnpm format` | Static checks. CI runs all three.                                                                           |
| `pnpm test`                                  | Vitest, next to the code as `*.test.ts`. Set `TEST_DATABASE_URL` to use a real Postgres.                    |
| `pnpm build && pnpm test:e2e`                | Playwright on a phone and a desktop viewport, against the production build.                                 |

## Libraries

| Need       | Choice                                                    | Why                                                                                                                               |
| ---------- | --------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Framework  | Next.js 16 App Router, React 19                           | Its docs ship in `node_modules/next/dist/docs/`; check them, because APIs changed in 16.                                          |
| Database   | Drizzle ORM and drizzle-kit                               | Typed SQL with plain, reviewable migration files.                                                                                 |
| Drivers    | `pg` for any `postgres://` URL, PGlite for `pglite:` URLs | `pg` supports the transactions turns need. PGlite is real Postgres in-process, for dev and tests.                                 |
| Validation | Zod 4                                                     | Also produces the JSON Schema for structured model output.                                                                        |
| Session    | `jose`                                                    | Signed, expiring cookie.                                                                                                          |
| Models     | Vercel AI SDK (`ai`, `@ai-sdk/*`)                         | One API over four hosted providers. Only `src/server/model/router` imports the SDK. Ollama is a local HTTP client in that folder. |
| Styling    | Tailwind CSS 4, `lucide-react`, Fontsource                | Theme tokens are CSS variables. Fonts are self-hosted.                                                                            |
| Tests      | Vitest, Playwright                                        |                                                                                                                                   |

TypeScript stays below 6.1 and ESLint on 9 until `eslint-config-next` supports newer versions.

## Layout and ownership

Work inside your slice's directories. If you need a change elsewhere, keep it small and tell the coordinator.

| Slice                 | Owns                                                                                                                                                                                                                                   |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1 Foundation (shared) | `src/contracts`, `src/db`, `drizzle`, `src/server/auth`, `src/server/http`, `src/server/world-data`, `src/server/model/{provider,fake,index}.ts`, `src/components`, `src/fixtures`, `src/test`, `src/proxy.ts`, the pages in `src/app` |
| 2 Dice and router     | `src/server/rules`, `src/server/model/router`, and the marked line in `src/server/model/index.ts`                                                                                                                                      |
| 3 Library and creator | `src/features/library`, `src/features/creator`, `src/server/creation`, `src/app/api/worlds/route.ts`, `src/app/(app)/(library)`                                                                                                        |
| 4 Drawer and settings | `src/features/drawer`, `src/server/settings`, `src/app/api/worlds/[worldId]/{settings,story}`                                                                                                                                          |
| 5 Turn engine         | `src/server/turns`, `src/app/api/worlds/[worldId]/{turns,undo}`                                                                                                                                                                        |
| 6 Play view           | `src/features/play`, `src/app/api/worlds/[worldId]/scenes`                                                                                                                                                                             |
| 7 Launch              | `e2e` smoke tests, `public`, `src/app/manifest.ts`, icons, deployment                                                                                                                                                                  |

Each slice may add its own `e2e/<slice>.spec.ts`. Tests run in parallel on one database, so a test that changes a world needs its own copy from `scripts/seed-e2e.ts`. Pages load data and pass it to one component per slice: `Library`, `WorldCreator`, `PlayView` and `WorldDrawer`. Build inside those and the pages need no edits.

## Rules

**Migrations and shared contracts.** Changes to `src/db/schema.ts`, `drizzle/` or `src/contracts/` go in their own small commit, separate from feature work, and you tell the coordinator. Never edit a migration that is on `main`; add a new one. If two branches both add a migration, the later one deletes its own, rebases and generates it again.

**Secrets of the story.** `src/contracts` is safe for the browser. `src/contracts/server` can hold the hidden plot, and importing it into client code fails the build. Rows become client types only in `src/server/world-data/views.ts`, which copies fields by name. Send `StateChange[]`, never a raw `stateDiff`. NPC facts marked `isSecret` stay on the server. The player reads and edits the rolling summary, so never put the hidden plot in a `summary` prompt.

**The gate.** `src/proxy.ts` covers every path except the allowlist in `src/server/auth/gate.ts`. Wrap every route handler in `apiRoute()`, and call `requireSession()` first in every page that loads data. Server actions are banned by lint because they can be posted to a public path.

**Models.** Get a provider from `getModelProvider()` and describe the situation in `routing`. Never name a model. `generateObject` already validates and retries once. A 429, 503 or 529 moves to the slot's backup model; if text was already streamed, a `reset` event comes first and the reader must drop it. When every model is rate limited, the error is `rate_limited` with a `retryAt` if known; `toApiErrorBody()` passes both to the client. Never attach an SDK error as a `cause`, because it holds the prompt. In tests, pass a `createFakeModelProvider({ task: responder })`. `MODEL_PROVIDER=ollama` uses a local Ollama server (`OLLAMA_MODEL_FAST`, with the other slots falling back to it). Outside production the default stays `fake`.

**Dice.** `rollForAction()` in `src/server/rules` is the only place a roll happens. Give it the action check, the world's frequency setting and the saved state. A model may name what helps, but only the saved state grants a modifier. List `modifierSources()` in the action check's prompt.

**Styling.** Use the token classes (`bg-canvas`, `bg-surface`, `text-ink`, `text-muted`, `border-line`, `bg-accent`, `text-on-accent`, `text-danger`), never raw colours, so all three themes work. Touch targets are at least 44px. Story text uses `font-serif`.

**Fresh data.** The server holds the only copy of world state. After a successful change, call `router.refresh()` so the play view and drawer both update. `openWorldDrawer(section?)` from `src/features/drawer/open-world-drawer.ts` opens the drawer from anywhere on the play page.

## Turn and state conventions

- The opening scene is turn 0, with no `user_action` and no `state_before`. Its `request_id` is the create-world request's id.
- Every scene uses the standing orders in `gameMasterPrompt()` (`src/server/creation/game-master.ts`). The opening's prompts also leave out the hidden plot and secret facts, so it cannot give them away.
- `worlds.turn_count` equals the latest scene's `turn_number`. A turn request names the turn it will create. If that is not `turn_count + 1`, answer `stale_turn`.
- `scenes.request_id` is unique. When a request id already exists, return the saved scene.
- Save a turn in one transaction: the scene, the state changes and the world row.
- Undo restores `state_before`, row ids included, and deletes the scene. It clears `ended_at` and `ended_reason` when the undone turn ended the world.
- Score deltas in a saved `state_diff` are the amounts applied after clamping to -10 to +10.
- NPC, item and faction names are unique per world, ignoring case, and diffs refer to them by name.
