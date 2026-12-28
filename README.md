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

Commands, layout and conventions are in [AGENTS.md](AGENTS.md).
