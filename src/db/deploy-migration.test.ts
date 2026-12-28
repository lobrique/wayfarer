import { describe, expect, it } from "vitest";
import { planDeployMigration } from "./deploy-migration";

const plan = (env: Record<string, string>) =>
  planDeployMigration({ NODE_ENV: "production", ...env });
const production = { VERCEL: "1", VERCEL_ENV: "production" };
const preview = { VERCEL: "1", VERCEL_ENV: "preview" };
const pooled = { DATABASE_URL: "postgres://localhost/pooled" };

describe("planDeployMigration", () => {
  it("migrates production, over the direct connection when there is one", () => {
    expect(plan({ ...production, ...pooled })).toEqual({ url: pooled.DATABASE_URL });
    const direct = { DATABASE_URL_UNPOOLED: "postgres://localhost/direct" };
    expect(plan({ ...production, ...pooled, ...direct })).toEqual({
      url: direct.DATABASE_URL_UNPOOLED,
    });
  });

  it("stops a production deployment that has no database", () => {
    expect(() => plan(production)).toThrow("DATABASE_URL is not set");
  });

  it("leaves the database alone from a preview unless told it has its own", () => {
    expect(plan({ ...preview, ...pooled })).toHaveProperty("skipped");
    expect(plan(preview)).toHaveProperty("skipped");
    expect(plan({ ...preview, ...pooled, MIGRATE_PREVIEW: "true" })).toEqual({
      url: pooled.DATABASE_URL,
    });
  });

  it("does nothing outside Vercel without a database", () => {
    expect(plan({})).toHaveProperty("skipped");
  });
});
