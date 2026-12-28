import "server-only";

export type DeployMigration = { url: string } | { skipped: string };

/**
 * Decides what a deployment build does to the database. A preview builds a branch
 * that is not merged, often with the production connection string, so it changes a
 * database only when `MIGRATE_PREVIEW` says that the preview has its own.
 */
export function planDeployMigration(env: NodeJS.ProcessEnv): DeployMigration {
  const isPreview = env.VERCEL_ENV === "preview";
  if (isPreview && env.MIGRATE_PREVIEW !== "true") {
    return { skipped: "this is a preview and MIGRATE_PREVIEW is not true" };
  }
  if (!env.DATABASE_URL) {
    if (env.VERCEL && !isPreview) {
      throw new Error("DATABASE_URL is not set. Add it to the Vercel project, then redeploy.");
    }
    return { skipped: "DATABASE_URL is not set" };
  }
  // Neon's pooled endpoint is for app traffic. Migrations use the direct one when it is set.
  return { url: env.DATABASE_URL_UNPOOLED || env.DATABASE_URL };
}
