import "./env";
import { connect, databaseUrl, isInProcess } from "@/db/client";
import { runIllustrationConsumerOnce } from "@/server/illustration/consumer";
import { resolveIllustrationAdapter } from "@/server/illustration/adapters/resolve";

const pollMs = Number(process.env.WAYFARER_ILLUSTRATION_POLL_MS ?? 3_000);

const url = databaseUrl();
const connection = await connect(url);
if (isInProcess(url)) await connection.migrate();

const adapter = resolveIllustrationAdapter();
console.log(
  `Illustration worker started (adapter=${adapter.id}, poll=${pollMs}ms, db=${isInProcess(url) ? "pglite" : "postgres"})`,
);
console.log("Press Ctrl+C to stop.");

let stopping = false;
for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    stopping = true;
  });
}

while (!stopping) {
  const didWork = await runIllustrationConsumerOnce(connection.db);
  if (!didWork) {
    await sleep(pollMs);
  }
}

await connection.close();
console.log("Illustration worker stopped.");

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
