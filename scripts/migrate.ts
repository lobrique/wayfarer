import "./env";
import { connect, databaseUrl, isInProcess } from "@/db/client";

// Neon's pooled endpoint is for app traffic. Migrations use the direct one when it is set.
const url = process.env.DATABASE_URL_UNPOOLED || databaseUrl();
const connection = await connect(url);
await connection.migrate();
await connection.close();
console.log(`Migrated ${isInProcess(url) ? url : new URL(url).hostname}`);
