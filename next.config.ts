import type { NextConfig } from "next";

/** Hostnames only — no scheme or port. Comma-separated in ALLOWED_DEV_ORIGINS. */
function allowedDevOriginsFromEnv(): string[] | undefined {
  const raw = process.env.ALLOWED_DEV_ORIGINS?.trim();
  if (!raw) return undefined;
  const origins = raw
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);
  return origins.length > 0 ? origins : undefined;
}

const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "same-origin" },
  { key: "X-Robots-Tag", value: "noindex, nofollow" },
];

const nextConfig: NextConfig = {
  allowedDevOrigins: allowedDevOriginsFromEnv(),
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
