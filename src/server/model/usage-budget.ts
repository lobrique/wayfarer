import "server-only";
import {
  billableModelTask,
  MONTHLY_MODEL_USAGE_BUDGET_UNITS,
  unitsForSlot,
} from "@/contracts/model-pricing";
import type { ModelUsageMeter } from "@/contracts/model-pricing";
import { eq } from "drizzle-orm";
import type { Db } from "@/db/client";
import { userModelUsage } from "@/db/schema";
import type { SessionUserId } from "@/server/auth/gate";
import type { ModelRouting, ModelTask } from "./provider";
import { chooseModelSlot } from "./router/slots";

const METER_ZONE = "America/Indianapolis";

export function currentUsagePeriod(now = new Date()): { monthKey: string; periodLabel: string } {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: METER_ZONE,
    year: "numeric",
    month: "long",
  }).formatToParts(now);
  const year = parts.find((p) => p.type === "year")?.value ?? "1970";
  const month = parts.find((p) => p.type === "month")?.value ?? "January";
  const monthNum = Number(
    new Intl.DateTimeFormat("en-US", { timeZone: METER_ZONE, month: "numeric" }).format(now),
  );
  const monthKey = `${year}-${String(monthNum).padStart(2, "0")}`;
  return { monthKey, periodLabel: `${month} ${year}` };
}

/** Records budget units when the task is billable (not tone preview or custom traits). */
export async function recordModelUsage(
  userId: SessionUserId,
  task: ModelTask,
  routing: ModelRouting,
  db: Db,
): Promise<void> {
  if (!billableModelTask(task)) return;
  const slot = chooseModelSlot(task, routing);
  const units = unitsForSlot(slot);
  const { monthKey } = currentUsagePeriod();

  await db.transaction(async (tx) => {
    const row = await tx.query.userModelUsage.findFirst({
      where: eq(userModelUsage.userId, userId),
    });
    if (!row) {
      await tx.insert(userModelUsage).values({ userId, periodMonth: monthKey, unitsUsed: units });
      return;
    }
    if (row.periodMonth !== monthKey) {
      await tx
        .update(userModelUsage)
        .set({ periodMonth: monthKey, unitsUsed: units })
        .where(eq(userModelUsage.userId, userId));
      return;
    }
    await tx
      .update(userModelUsage)
      .set({ unitsUsed: row.unitsUsed + units })
      .where(eq(userModelUsage.userId, userId));
  });
}

export async function loadModelUsageMeter(userId: SessionUserId, db: Db): Promise<ModelUsageMeter> {
  const { monthKey, periodLabel } = currentUsagePeriod();
  const row = await db.query.userModelUsage.findFirst({
    where: eq(userModelUsage.userId, userId),
  });
  const usedUnits = row && row.periodMonth === monthKey ? row.unitsUsed : 0;
  return {
    usedUnits,
    budgetUnits: MONTHLY_MODEL_USAGE_BUDGET_UNITS,
    periodLabel,
  };
}
