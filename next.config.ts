import type { NextConfig } from "next";
import { allowedDevOriginsFromEnv } from "./src/server/http/allowed-dev-origins";

const allowedDevOrigins = allowedDevOriginsFromEnv();
if (process.env.NODE_ENV === "development" && allowedDevOrigins?.length) {
  console.log(
    `[wayfarer] allowedDevOrigins: ${allowedDevOrigins.join(", ")} (from ALLOWED_DEV_ORIGINS)`,
  );
}

const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "same-origin" },
  { key: "X-Robots-Tag", value: "noindex, nofollow" },
];

const nextConfig: NextConfig = {
  allowedDevOrigins,
  poweredByHeader: false,
  // AGENTS.md is written by hand; stop `next dev` from adding its own sections.
  agentRules: false,
  experimental: { agentUpgrade: false },
  serverExternalPackages: ["@electric-sql/pglite"],
  // PGlite is the in-process database for dev and tests. Production uses Neon,
  // so its WASM build stays out of the deployed functions.
  outputFileTracingExcludes: {
    "/**": ["./node_modules/**/@electric-sql/**", "./.data/**"],
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
