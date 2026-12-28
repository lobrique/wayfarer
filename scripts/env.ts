import nextEnv from "@next/env";

// Reads .env.local the way Next.js does, so scripts and the app use the same database.
nextEnv.loadEnvConfig(process.cwd(), process.env.NODE_ENV !== "production");
