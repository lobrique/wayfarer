# Wayfarer

A private, mobile-first app for choose-your-own-adventure stories in worlds that remember you.

## Run it locally

You need Node 22 or later and pnpm (`corepack enable`). No database or model keys are required.

```bash
pnpm install
cp .env.example .env.local   # set WAYFARER_PASSCODE and SESSION_SECRET
pnpm db:seed                 # optional: adds a sample world
pnpm dev
```

To try the app on a phone over Wi‑Fi, run `pnpm dev -- --hostname 0.0.0.0`, open `http://<your-lan-ip>:3000`, and set `ALLOWED_DEV_ORIGINS` in `.env.local` to that hostname (see `.env.example`). Without it, Next.js blocks dev JavaScript from the LAN IP and pages such as **New world** can look stuck on a loading skeleton even though `localhost` on your computer works.

Stories are canned until you add a model key. To use real models for free:

1. Create a key in [Google AI Studio](https://aistudio.google.com/apikey), in a project without billing.
2. In `.env.local`, set `GEMINI_API_KEY` and `MODEL_PROVIDER=router`. The suggested models are already filled in.

On this free tier, Google may use your stories to improve its products, and people may read them, so leave out anything private. It also limits requests per day. `.env.example` lists a private, paid alternative.

To run the story on this machine instead, install [Ollama](https://ollama.com), pull one model, and set `MODEL_PROVIDER=ollama` and `OLLAMA_MODEL_FAST` to that model's name. The world and dialogue slots use the same model unless you name others, so a laptop such as an 18GB M3 Pro keeps a single model loaded. `.env.example` lists the URL, the slot names and how long the model stays in memory.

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

To install on an iPhone, open the site in Safari, then choose Share and **Add to Home Screen**. The installed app may ask for the passcode again.

## More

Commands, layout and conventions are in [AGENTS.md](AGENTS.md).
