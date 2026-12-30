import "server-only";
import type { TurnEvent, TurnRequest } from "@/contracts";
import { actionCheckSchema, sceneOutcomeSchema } from "@/contracts/server";
import type { Db } from "@/db/client";
import type { SessionUserId } from "@/server/auth/gate";
import { ApiError } from "@/server/http/api-route";
import { getModelProvider, type ModelProvider, type ModelStreamEvent } from "@/server/model";
import {
  effectiveNarrationUsageStop,
  readSessionRampConfig,
} from "@/server/model/router/session-ramp";
import { recordModelUsage } from "@/server/model/usage-budget";
import { flawFortunePool, fortuneBalanceForTurn } from "@/server/characters/fortune";
import { traitsForRolls } from "@/server/characters/traits";
import {
  actionIsRisky,
  hardcoreDeathFromRoll,
  hardcoreDeathWarningIssued,
  reconcileTurnEnding,
  rollForAction,
  type RollState,
} from "@/server/rules";
import type { FortuneLedger } from "@/server/rules/trait-modifiers";
import type { RollDie } from "@/server/rules/dice";
import { ownedActiveWorld } from "@/server/world-data/scope";
import {
  stripSceneForStoryMode,
  stripWorldSummaryForStoryMode,
  turnRulesSettings,
} from "@/server/world-data/story-mode";
import { npcNamesMentionedInText } from "@/server/world-data/sync-npc-in-scene";
import { toScene, toWorldSummary } from "@/server/world-data/views";
import { filterRedundantChoices } from "@/server/choices/filter-redundant-choices";
import { choiceFromGenerated } from "./normalize-choice";
import { stripEmbeddedChoiceList } from "@/lib/strip-embedded-choices";
import { actionCheckPrompt, narrationPrompt, sceneOutcomePrompt, summaryPrompt } from "./prompts";
import { describeUserAction, findSceneByRequestId, loadTurnContext } from "./load";
import { resolveLastTeaser } from "./last-teaser";
import { buildStateBefore, saveTurn } from "./save-turn";

export type TurnEventSink = (event: Exclude<TurnEvent, { type: "turn_failed" }>) => void;

export interface RunTurnDeps {
  db: Db;
  provider?: ModelProvider;
  rollDie?: RollDie;
}

/** Runs model work for one turn and saves when complete. Throws on validation errors. */
export async function runTurn(
  worldId: string,
  userId: SessionUserId,
  request: TurnRequest,
  sink: TurnEventSink,
  signal: AbortSignal | undefined,
  deps: RunTurnDeps,
): Promise<void> {
  const provider = deps.provider ?? getModelProvider();
  const existing = await findSceneByRequestId(request.requestId, deps.db);
  if (existing) {
    if (existing.worldId !== worldId) {
      throw new ApiError("invalid_request", "That request belongs to another world.");
    }
    const savedWorld = await deps.db.query.worlds.findFirst({
      columns: { worldBible: false },
      where: ownedActiveWorld(worldId, userId),
    });
    if (!savedWorld) throw new ApiError("not_found", "That world no longer exists.");
    sink({
      type: "turn_completed",
      scene: stripSceneForStoryMode(toScene(existing), savedWorld.storyMode),
      world: stripWorldSummaryForStoryMode(toWorldSummary(savedWorld), savedWorld.storyMode),
    });
    return;
  }

  const ctx = await loadTurnContext(worldId, userId, deps.db);
  const rulesSettings = turnRulesSettings(ctx.settings);
  if (ctx.world.turnCount + 1 !== request.turnNumber) {
    throw new ApiError("stale_turn", "That turn has passed.");
  }
  if (ctx.world.endedAt) {
    throw new ApiError("world_ended", "This story has ended.");
  }

  const usageStop = request.modelUsageStop ?? ctx.settings.modelUsageStop;
  const sessionRamp = readSessionRampConfig(process.env);
  const rollingSummaryAtStart = ctx.world.rollingSummary;
  const userAction = describeUserAction(request.action, ctx.latestScene);
  const stateBefore = buildStateBefore(
    ctx.world,
    ctx.character,
    ctx.npcs,
    ctx.inventory,
    ctx.factions,
  );

  sink({ type: "turn_started", requestId: request.requestId, turnNumber: request.turnNumber });

  const checkPrompt = actionCheckPrompt(ctx, userAction, rulesSettings);
  const { object: check } = await provider.generateObject({
    task: "action_check",
    routing: { usageStop },
    system: checkPrompt.system,
    messages: [{ role: "user", content: checkPrompt.user }],
    schema: actionCheckSchema,
    signal,
  });
  await recordModelUsage(userId, "action_check", { usageStop }, deps.db);

  const flawPool = flawFortunePool(ctx.traitRows);
  const fortunePoints = fortuneBalanceForTurn(
    ctx.character.fortunePoints,
    flawPool,
    ctx.latestScene.createdAt,
    new Date(),
  );
  const fortuneLedger: FortuneLedger = { points: fortunePoints, spent: 0 };
  const rollState: RollState = {
    character: { traits: traitsForRolls(ctx.traitRows) },
    inventory: ctx.inventory,
    npcs: ctx.npcs,
    factions: ctx.factions,
  };
  const roll = rollForAction(
    check,
    { rngFrequency: rulesSettings.rngFrequency, state: rollState, fortune: fortuneLedger },
    deps.rollDie,
  );
  if (roll) sink({ type: "roll", roll });

  const narration = narrationPrompt(ctx, userAction, roll, ctx.settings);
  const narrationRouting = {
    usageStop: effectiveNarrationUsageStop(sessionRamp, {
      playerStop: usageStop,
      turnNumber: request.turnNumber,
      lastOpenedAt: ctx.world.lastOpenedAt,
      isPivotal: check.isPivotal,
      deepScene: request.deepScene,
      oneTurnOverride: request.modelUsageStop !== undefined,
    }),
    deepScene: request.deepScene,
    sceneKind: check.sceneKind,
    isPivotal: check.isPivotal,
  };
  const streamed = await readNarration(
    provider.streamText({
      task: "narration",
      routing: narrationRouting,
      system: narration.system,
      messages: [{ role: "user", content: narration.user }],
      signal,
    }),
    sink,
  );
  await recordModelUsage(userId, "narration", narrationRouting, deps.db);

  const narrativeText = stripEmbeddedChoiceList(streamed.text);
  if (narrativeText !== streamed.text) {
    sink({ type: "narration_reset" });
    sink({ type: "narration_delta", text: narrativeText });
  }

  const outcomePrompt = sceneOutcomePrompt(ctx, userAction, narrativeText, ctx.settings);
  const outcomeRouting = { usageStop, sceneKind: check.sceneKind, isPivotal: check.isPivotal };
  const { object: outcome } = await provider.generateObject({
    task: "scene_outcome",
    routing: outcomeRouting,
    system: outcomePrompt.system,
    messages: [{ role: "user", content: outcomePrompt.user }],
    schema: sceneOutcomeSchema,
    signal,
  });
  await recordModelUsage(userId, "scene_outcome", outcomeRouting, deps.db);

  const forcedDeath = hardcoreDeathFromRoll({
    consequences: rulesSettings.consequences,
    deathWarningIssued: hardcoreDeathWarningIssued(ctx.latestScene.choices),
    actionRisky: actionIsRisky(request.action, ctx.latestScene.choices),
    roll,
  });
  const stateDiff = {
    ...outcome.stateDiff,
    ending: reconcileTurnEnding(rulesSettings.consequences, outcome.stateDiff.ending, forcedDeath),
  };

  const generatedChoices = stateDiff.ending
    ? []
    : filterRedundantChoices(outcome.choices, {
        narration: narrativeText,
        playerAction: userAction,
      });
  const choices = generatedChoices.map((choice, index) =>
    choiceFromGenerated(String(index + 1), choice),
  );

  let rollingSummaryNext: string | null = null;
  let summaryChanged = false;
  if (request.turnNumber % 10 === 0) {
    const prompt = summaryPrompt(ctx.world, ctx.bible, ctx.recentScenes, rollingSummaryAtStart);
    const summary = await provider.generateText({
      task: "summary",
      routing: { usageStop },
      system: prompt.system,
      messages: [{ role: "user", content: prompt.user }],
      signal,
    });
    await recordModelUsage(userId, "summary", { usageStop }, deps.db);
    rollingSummaryNext = summary.text.trim();
    summaryChanged = rollingSummaryNext !== rollingSummaryAtStart;
  }

  const lastTeaser = await resolveLastTeaser(
    narrativeText,
    streamed.modelId,
    provider,
    userId,
    deps.db,
    signal,
  );

  const npcsInScene =
    outcome.npcsInScene.length > 0
      ? outcome.npcsInScene
      : npcNamesMentionedInText(narrativeText, ctx.npcs);

  const saved = await saveTurn(
    {
      worldId,
      characterId: ctx.character.id,
      requestId: request.requestId,
      turnNumber: request.turnNumber,
      userAction,
      roll,
      narrativeText,
      choices,
      stateDiff,
      stateBefore,
      modelUsed: streamed.modelId,
      rollingSummaryAtStart,
      rollingSummaryNext,
      summaryChanged,
      fortunePointsAfter: fortuneLedger.points,
      lastTeaser,
      npcsInScene,
    },
    deps.db,
  );

  sink({
    type: "turn_completed",
    scene: stripSceneForStoryMode(saved.scene, ctx.settings.storyMode),
    world: stripWorldSummaryForStoryMode(saved.world, ctx.settings.storyMode),
  });
}

async function readNarration(
  events: AsyncIterable<ModelStreamEvent>,
  sink: TurnEventSink,
): Promise<{ text: string; modelId: string }> {
  let text = "";
  for await (const event of events) {
    if (event.type === "delta") {
      text += event.text;
      sink({ type: "narration_delta", text: event.text });
    } else if (event.type === "reset") {
      text = "";
      sink({ type: "narration_reset" });
    } else {
      return { text, modelId: event.modelId };
    }
  }
  throw new Error("narration stream ended without done");
}
