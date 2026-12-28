import "./env";
import { connect } from "@/db/client";
import { planDeployMigration } from "@/db/deploy-migration";

// Runs before `next build` on Vercel. Safe to repeat: applied migrations are skipped.
const plan = planDeployMigration(process.env);
if ("skipped" in plan) {
  console.log(`Skipped migrations: ${plan.skipped}.`);
} else {
  const connection = await connect(plan.url);
  try {
    await connection.migrate();
  } finally {
    await connection.close();
  }
  console.log("Database is up to date.");
}
