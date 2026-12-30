# Wayfarer

A private, mobile-first app for choose-your-own-adventure stories in worlds that remember you.

## Run it locally

You need Node 22 or later and pnpm (`corepack enable`). Run `nvm use` in the repo (`.nvmrc` pins Node 22 LTS; avoid Node 24 for local dev). No database or model keys are required.

```bash
pnpm install
cp .env.example .env.local   # set WAYFARER_PASSCODE and SESSION_SECRET
pnpm db:seed                 # optional: adds a sample world
pnpm dev
```

Outside production, stories stay canned until you pick a model provider below. Postgres is optional in dev; without `DATABASE_URL`, the app keeps data in `.data/dev`.

### After merging on GitHub

When a PR lands on `main`, sync your machine before you keep developing:

```bash
pnpm update:local  # fetch, reset main to origin/main, then pnpm sync
pnpm dev           # restart if it was already running
```

`update:local` is for local machines only (not CI). It runs `git fetch`, checks out `main`, `git reset --hard origin/main`, then `pnpm sync` (`install` + `db:migrate`). If you prefer a merge instead of reset, use `git pull` and `pnpm sync` yourself.

**Production:** Vercel runs `vercel-build`, which applies migrations before each deploy. You do not migrate Neon by hand for normal deploys.

**Merge notes:** When a PR adds or changes files under `drizzle/`, the coordinator should call that out in the merge summary so you know `pnpm sync` (or the hook below) is required.

**Optional — migrate on pull:** To run `pnpm db:migrate` automatically when `git pull` merges commits that touch `drizzle/*.sql`, enable the repo hook path once:

```bash
git config core.hooksPath scripts/git-hooks
chmod +x scripts/git-hooks/post-merge
```

Hooks are local and opt-in (not Husky). After a merge on GitHub, `pnpm update:local` is the usual path; use `pnpm sync` alone when you already updated `main` with `git pull`.

### Empty reply or no lines in the `pnpm dev` terminal

When a request reaches Next, the dev terminal prints a line such as `GET /unlock 200 in … (… proxy.ts: …)`. If `curl` or the browser connects but that terminal stays silent, something else is probably bound to port 3000, or you are not hitting the Node process you started (common on Mac with `localhost` vs `127.0.0.1`).

In a second terminal, while `pnpm dev` is running:

1. `lsof -iTCP:3000 -sTCP:LISTEN` — note the listening PID and command.
2. `curl -v http://127.0.0.1:3000/unlock` — expect HTTP 200 and HTML.
3. In the `pnpm dev` terminal — a new `GET /unlock …` line (with `proxy.ts` in the timing) means Next received the request.

If step 3 stays empty while step 2 connects, you are probably not talking to the `node` from `pnpm dev`. A common Mac + **Cursor** case: `lsof` shows `Cursor` on `localhost:PORT` and `node` on `*:PORT` (any port — changing to `3001` alone does not help if Cursor auto-forwards again). `curl` and the browser on `127.0.0.1` or `localhost` can hit Cursor and return an empty reply while the Wayfarer terminal stays silent.

**Fix or workaround:** In Cursor’s **Ports** panel, stop forwarded ports and turn off auto-forward for localhost. Close Simple Browser tabs that opened the dev URL. Until forwarding is off, open the **Network** URL that `pnpm dev` prints (for example `http://192.168.x.x:3000/unlock`) — that LAN address reaches `node`, not Cursor’s `localhost` listener. You can also run `pnpm dev -- -p 3001` after clearing forwards. If the only listener is wrong, stop it and restart `pnpm dev`. Otherwise try `pnpm dev -- --no-turbopack`. For a phone on Wi‑Fi, use `pnpm dev -- --hostname 0.0.0.0` and `ALLOWED_DEV_ORIGINS` as in [iPhone](#iphone).

## Happy paths

These are the setups that work well in practice. Copy variable names from `.env.example`; values below are the ideas, not a full env file.

### Production PWA (Vercel)

**Smoke test the deploy:** Import the repo into [Vercel](https://vercel.com/new), point `DATABASE_URL` at [Neon](https://neon.com), set passcodes and `SESSION_SECRET`, and set `MODEL_PROVIDER=fake`. Unlock the site, create a world, and play a turn with canned text. No API keys and no Ollama—Vercel cannot reach a model on your laptop.

**Real stories away from home:** When smoke testing looks good, set `MODEL_PROVIDER=router` (or leave it unset; production defaults to `router`), add `GEMINI_API_KEY`, and copy the six `*_MODEL` lines from `.env.example`. Redeploy. See [Gemini production checklist](#gemini-production-checklist) and the [deploy variable table](#deploy-to-vercel-and-neon).

Ollama only runs on a machine you control; do not set `MODEL_PROVIDER=ollama` on Vercel.

### Illustration worker (optional)

Beat artwork uses a Postgres job queue and a **separate** `pnpm illustration:worker` process (home GPU or dev placeholders). See [docs/illustration-worker.md](docs/illustration-worker.md).

### Local studio (Mac + Ollama)

Install [Ollama](https://ollama.com), pull a model (`ollama pull llama3.1:8b` or similar), and confirm the name with `ollama list`.

In `.env.local`:

- `MODEL_PROVIDER=ollama`
- `OLLAMA_MODEL_FAST` must match the **NAME** column from `ollama list` exactly (for example `llama3.1:8b`).

Restart `pnpm dev` after any `.env.local` change. The first world creation and first turn can be slow while Ollama loads the model.

Optional: set `OLLAMA_MODEL_WORLD` to a larger or different model if you want stronger world JSON; leave `OLLAMA_MODEL_DIALOGUE` empty to reuse `OLLAMA_MODEL_FAST` so only one model stays loaded. Slot details and `OLLAMA_KEEP_ALIVE` are in `.env.example`.

### Hybrid (fake worlds, Ollama turns)

On the same machine and the same local database (unset `DATABASE_URL` or keep your dev Postgres), create worlds quickly with `MODEL_PROVIDER=fake`, then switch to `MODEL_PROVIDER=ollama` with `OLLAMA_MODEL_FAST` set and restart `pnpm dev`. Existing worlds and runs stay in the DB; only new generation uses Ollama.

### iPhone

**Production or any HTTPS deploy:** Open the site in Safari, tap Share, then **Add to Home Screen**. The installed PWA may ask for the passcode again.

**Dev over Wi‑Fi (optional):** Run `pnpm dev:lan` (or `pnpm dev -- --hostname 0.0.0.0`), open `http://<your-lan-ip>:3000` on the phone (or the same URL on your Mac to test), and set `ALLOWED_DEV_ORIGINS` in `.env.local` to that LAN IP hostname — not `localhost`. Restart dev after editing; on startup you should see `[wayfarer] allowedDevOrigins: …` in the terminal. Without the allowlist, Next.js returns **403** for `/_next/*` while document routes still return **200**, so **New world** looks stuck on gray loading bars even though the dev log shows `GET /worlds/new 200`. Wildcards and examples are in `.env.example`.

Add to Home Screen over plain HTTP on a LAN dev URL is unreliable; use HTTPS on Vercel (or similar) for the install you keep.

### Stuck or slow on **New world** (`/worlds/new`)

The creator is mostly client-side. After C2, trait pools made the bundle larger; the world step should appear in the initial HTML, and later steps load on demand. If you still see only gray bars for many seconds on `127.0.0.1`, check the browser console for script errors and run the steps under [After pulling C1/C2](#after-pulling-c1c2-character-schema).

#### LAN dev only

If dev assets are blocked, the document loads but client JavaScript never runs.

1. **Network (same tab, LAN URL):** Reload and filter for `_next`. Failed script or chunk requests with status **403** mean `ALLOWED_DEV_ORIGINS` is missing, wrong, or dev was not restarted after `.env.local` changed. Fix: `ALLOWED_DEV_ORIGINS=<lan-ip>` (or `192.168.1.*`), `pnpm dev:lan`, confirm the `[wayfarer] allowedDevOrigins` line on startup. `--hostname 0.0.0.0` is for reachability from other devices; the allowlist fixes asset blocking for any non-`localhost` hostname, including opening the Network URL on the same Mac.
2. **Console:** `crypto.randomUUID is not a function` on **New world** means the page is on plain HTTP at a LAN hostname (browsers only expose `randomUUID` in secure contexts; `localhost` is special-cased). Set `ALLOWED_DEV_ORIGINS` so scripts load, then use a build that includes `randomRequestId()` (falls back to `getRandomValues` for ids). If `_next/static` scripts are **200** or **304** but Firefox repeats `can't connect to ws://…/_next/hmr`, that is **Turbopack hot reload only** — it does not block the new-world form after the first load. Reload manually after code changes. For everyday work on the Mac when Cursor is not stealing `localhost`, use `http://127.0.0.1:3000` (or `localhost`) so HMR uses loopback. Other red errors after scripts load point to a runtime bug.
3. **Schema:** If only some API routes fail, run `pnpm db:migrate` after pulling (C1+). `/worlds/new` does not need migrations to render; a migrate gap will not cause this skeleton by itself.

### After pulling C1/C2 (character schema)

Character fields and traits need the latest schema in your local database. After [merging on GitHub](#after-merging-on-github), `git pull` and `pnpm sync` are enough; the steps below are the same migrate path if you already pulled.

If migrate errors mention missing tables or bad columns against an old in-process DB, stop `pnpm dev` and reset dev storage:

```bash
rm -rf .data/dev
pnpm db:migrate   # PGlite recreates on next dev start
```

Then restart `pnpm dev`. `/worlds/new` does not call the database to render; migrate problems show up when you **Create world**, not as an endless skeleton on loopback.

#### Firefox on a LAN IP (`ws://192.168.x.x:…/_next/hmr`)

Recent Firefox applies **Local Network Access** to WebSockets. A tab on `http://192.168.1.241:3000` may load the page and all `/_next/static` chunks while the HMR socket still fails — noisy console, but the UI should render once static assets succeed.

- **When you need fast refresh on the Mac:** prefer `http://127.0.0.1:3000` after clearing Cursor port forwards (see [Empty reply](#empty-reply-or-no-lines-in-the-pnpm-dev-terminal)).
- **When you need the LAN URL** (phone on Wi‑Fi, or testing the Network address): run `pnpm dev:lan`, keep `ALLOWED_DEV_ORIGINS` set to that IP, and in Firefox allow local-network access when prompted (Settings → Privacy & Security → Permissions → **Devices on your local network**, or the site permission). If there is no prompt, `about:config` → `network.lna.websocket.enabled` = `false` is a dev-only workaround ([Mozilla docs](https://support.mozilla.org/kb/control-personal-device-local-network-permissions-firefox)).

## Gemini production checklist

When you move from `fake` smoke tests to hosted models on Vercel:

1. Create a Postgres database in Neon and set `DATABASE_URL` (and optionally `DATABASE_URL_UNPOOLED`) for **Production** in Vercel.
2. Set `WAYFARER_PASSCODE` (at least 8 characters) and `SESSION_SECRET` (at least 32 characters, for example `openssl rand -base64 48`). Optionally set a different `WAYFARER_PARTNER_PASSCODE` for a second library.
3. Unset `MODEL_PROVIDER=fake` or set `MODEL_PROVIDER=router` (production default when unset).
4. Create a key in [Google AI Studio](https://aistudio.google.com/apikey) and set `GEMINI_API_KEY`.
5. Copy `FAST_MODEL`, `WORLD_MODEL`, `DIALOGUE_MODEL`, and the three `*_BACKUP_MODEL` values from `.env.example` into Vercel unless you use a paid provider block there instead.
6. Redeploy, unlock the site, and play a turn to confirm routing works.
7. On Gemini’s free tier, Google may use your stories to improve its products, and people may read them—leave out anything private. Daily limits apply; `.env.example` notes a billed, private alternative.

## Deploy to Vercel and Neon

1. Create a Postgres database in [Neon](https://neon.com).
2. Import this repo into [Vercel](https://vercel.com/new). Before the first deploy, set the variables below for the **Production** environment.
3. Deploy, open the site and unlock it.

| Variable                    | Needed   | Value                                                                                                                                                                    |
| --------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `DATABASE_URL`              | Yes      | Neon's pooled connection string.                                                                                                                                         |
| `DATABASE_URL_UNPOOLED`     | Optional | Neon's direct connection string. Migrations use it when it is set.                                                                                                       |
| `WAYFARER_PASSCODE`         | Yes      | At least 8 characters. Opens the primary library.                                                                                                                        |
| `SESSION_SECRET`            | Yes      | At least 32 characters, for example from `openssl rand -base64 48`.                                                                                                      |
| `WAYFARER_PARTNER_PASSCODE` | Optional | At least 8 characters, different from the first. Opens a separate library.                                                                                               |
| `MODEL_PROVIDER`            | Optional | `router`, which is also the default in production. `ollama` works only on your own machine, and `fake` serves canned stories.                                            |
| Models and keys             | Yes      | `FAST_MODEL`, `WORLD_MODEL` and `DIALOGUE_MODEL`, plus each provider's key, such as `GEMINI_API_KEY`. Copy the suggested models, and their backups, from `.env.example`. |

Vercel runs the `vercel-build` script, which applies new database migrations and then builds the app. Applied migrations are skipped, so redeploying is safe. If a migration fails, the deploy stops and the live version stays up. Migrations run before the new version is live, so they must also work with the version they replace.

Preview deployments do not migrate, because they may share the production database. If yours have their own, such as a Neon branch for each preview, set `MIGRATE_PREVIEW=true` for the Preview environment.

For free local development with hosted models instead of Ollama, set `GEMINI_API_KEY` and `MODEL_PROVIDER=router` in `.env.local`; the same privacy note as step 7 above applies.

## More

Commands, layout and conventions are in [AGENTS.md](AGENTS.md).
