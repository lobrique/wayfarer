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

Stories are canned until you add a model key. To use real models for free:

1. Create a key in [Google AI Studio](https://aistudio.google.com/apikey), in a project without billing.
2. In `.env.local`, set `GEMINI_API_KEY` and `MODEL_PROVIDER=router`. The suggested models are already filled in.

On this free tier, Google may use your stories to improve its products, and people may read them, so leave out anything private. It also limits requests per day. `.env.example` lists a private, paid alternative.

Commands, layout and conventions are in [AGENTS.md](AGENTS.md).
