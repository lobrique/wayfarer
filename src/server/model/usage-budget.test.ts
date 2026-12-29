import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { billableModelTask } from "@/contracts/model-pricing";
import type { DbConnection } from "@/db/client";
import { eq } from "drizzle-orm";
import { userModelUsage } from "@/db/schema";
import { createTestDb } from "@/test/db";
import { currentUsagePeriod, loadModelUsageMeter, recordModelUsage } from "./usage-budget";

describe("usage budget", () => {
  let connection: DbConnection;

  beforeAll(async () => {
    connection = await createTestDb();
  });
  afterAll(() => connection.close());

  it("does not bill tone preview or custom traits", () => {
    expect(billableModelTask("tone_preview")).toBe(false);
    expect(billableModelTask("custom_trait")).toBe(false);
    expect(billableModelTask("premise_preview")).toBe(false);
  });

  it("accumulates units for billable calls and resets on a new month", async () => {
    await connection.db.delete(userModelUsage);
    await recordModelUsage("primary", "action_check", { usageStop: "balanced" }, connection.db);
    await recordModelUsage("primary", "action_check", { usageStop: "balanced" }, connection.db);
    const meter = await loadModelUsageMeter("primary", connection.db);
    expect(meter.usedUnits).toBe(2);

    const { monthKey } = currentUsagePeriod();
    const [yearStr, monthStr] = monthKey.split("-");
    const year = Number(yearStr);
    const month = Number(monthStr);
    const nextMonth =
      month === 12 ? `${year + 1}-01` : `${year}-${String(month + 1).padStart(2, "0")}`;
    await connection.db
      .update(userModelUsage)
      .set({ periodMonth: nextMonth })
      .where(eq(userModelUsage.userId, "primary"));

    const rolled = await loadModelUsageMeter("primary", connection.db);
    expect(rolled.usedUnits).toBe(0);
  });
});
