import "./env";
import { connect, databaseUrl } from "@/db/client";
import { copyOpeningWorldFixture, copyWorldFixture } from "@/fixtures/copy";
import { insertWorldFixture } from "@/fixtures/insert";
import { pellsLanding } from "@/fixtures/pells-landing";

// Playwright projects run at the same time on one database. Tests that change a
// world use their project's own copy, so they cannot disturb each other or the
// seeded world. e2e/drawer.spec.ts lists the paths.
const COPIES = { 1: "Drawer test world, mobile", 2: "Drawer test world, desktop" };
const PLAY_COPIES = { 3: "Play test world, mobile", 4: "Play test world, desktop" };

const connection = await connect(databaseUrl());
for (const [n, title] of Object.entries({ ...COPIES, ...PLAY_COPIES })) {
  const fixture = copyWorldFixture(pellsLanding, Number(n), title);
  fixture.world.userId = "primary";
  await insertWorldFixture(connection.db, fixture);
}
const opening = copyOpeningWorldFixture(pellsLanding, 5, "Play at opening");
opening.world.userId = "primary";
await insertWorldFixture(connection.db, opening);
await connection.close();
