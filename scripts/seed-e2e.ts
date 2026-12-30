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
const TAP_TO_ROLL_COPY = 6;

const connection = await connect(databaseUrl());
for (const [n, title] of Object.entries({ ...COPIES, ...PLAY_COPIES })) {
  const fixture = copyWorldFixture(pellsLanding, Number(n), title);
  fixture.world.userId = "primary";
  await insertWorldFixture(connection.db, fixture);
}
const opening = copyOpeningWorldFixture(pellsLanding, 5, "Play at opening");
opening.world.userId = "primary";
opening.world.loveInterestMode = "triangle";
const openingCast = copyWorldFixture(pellsLanding, 5, "Play at opening");
const dunstan = openingCast.npcs.find((npc) => npc.name === "Dunstan Orr");
if (dunstan) {
  opening.npcs.push({
    ...dunstan,
    isLoveInterest: true,
    relationshipScore: 0,
    relationshipLabel: "Stranger",
    lastInteraction: null,
    inScene: false,
  });
}
await insertWorldFixture(connection.db, opening);

const tapToRoll = copyWorldFixture(pellsLanding, TAP_TO_ROLL_COPY, "Tap to roll test world");
tapToRoll.world.userId = "primary";
tapToRoll.world.tapToRoll = true;
await insertWorldFixture(connection.db, tapToRoll);

const staleRecap = copyWorldFixture(pellsLanding, 7, "Stale recap e2e");
staleRecap.world.userId = "primary";
staleRecap.world.lastOpenedAt = new Date(Date.now() - 45 * 60 * 1000);
staleRecap.world.recapCache = {
  text: "You questioned the toll keeper and the rain kept on.",
  turnCount: staleRecap.world.turnCount,
};
await insertWorldFixture(connection.db, staleRecap);

await connection.close();
