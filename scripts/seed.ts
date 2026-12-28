import "./env";
import { connect, databaseUrl, isInProcess } from "@/db/client";
import { insertWorldFixture } from "@/fixtures/insert";
import { pellsLanding } from "@/fixtures/pells-landing";

const url = databaseUrl();
const connection = await connect(url);
if (isInProcess(url)) await connection.migrate();
await insertWorldFixture(connection.db, pellsLanding);
await connection.close();
console.log(`Seeded "${pellsLanding.world.title}"`);
