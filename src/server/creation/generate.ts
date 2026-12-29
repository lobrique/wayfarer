import "server-only";
import type { z } from "zod";
import type { Choice, CreateWorldRequest, CreateWorldStage } from "@/contracts";
import { modelUsageTierFromStop } from "@/contracts/settings";
import {
  generatedWorldSchema,
  hiddenPlotSchema,
  newFactionSchema,
  newItemSchema,
  newNpcSchema,
  sceneOutcomeSchema,
  worldBibleSchema,
  type GeneratedWorld,
} from "@/contracts/server";
import { ModelError, type ModelProvider } from "@/server/model";
import { choicesPrompt, openingPrompt, worldPrompt } from "./prompts";

const populatedWorldSchema = generatedWorldSchema.extend({
  npcs: generatedWorldSchema.shape.npcs.min(1),
  inventory: generatedWorldSchema.shape.inventory.min(1),
  factions: generatedWorldSchema.shape.factions.min(1),
});
const plottedWorldSchema = populatedWorldSchema.extend({
  bible: worldBibleSchema.extend({ hiddenPlot: hiddenPlotSchema }),
});

/** Turn 0 only needs choices: the generated world already is the state it opens on. */
const openingChoicesSchema = sceneOutcomeSchema
  .pick({ choices: true })
  .extend({ choices: sceneOutcomeSchema.shape.choices.min(3) });

export interface NewWorld {
  world: GeneratedWorld;
  opening: { narrativeText: string; choices: Choice[]; modelId: string };
}

export type ReportProgress = (stage: CreateWorldStage, title: string | null) => void;

/** Asks the models for a world and its opening scene. Saves nothing. */
export async function generateWorld(
  request: CreateWorldRequest,
  provider: ModelProvider,
  onProgress: ReportProgress,
  signal?: AbortSignal,
): Promise<NewWorld> {
  const { settings } = request;
  const routing = { usageTier: modelUsageTierFromStop(settings.modelUsageStop) };

  onProgress("world", null);
  const world = tidy(
    await askForWorld(request, provider, signal),
    settings.structure === "open_sandbox",
  );

  onProgress("opening", world.title);
  const openingPrompts = openingPrompt(request, world);
  const opening = await readNarration(
    provider.streamText({
      task: "narration",
      routing,
      system: openingPrompts.system,
      messages: [{ role: "user", content: openingPrompts.user }],
      signal,
    }),
  );

  onProgress("choices", world.title);
  const choicesPrompts = choicesPrompt(request, world, opening.text);
  const { object } = await provider.generateObject({
    task: "scene_outcome",
    routing,
    system: choicesPrompts.system,
    messages: [{ role: "user", content: choicesPrompts.user }],
    schema: openingChoicesSchema,
    signal,
  });

  return {
    world,
    opening: {
      narrativeText: opening.text,
      choices: object.choices.map((choice, index) => ({ id: String(index + 1), ...choice })),
      modelId: opening.modelId,
    },
  };
}

async function askForWorld(
  request: CreateWorldRequest,
  provider: ModelProvider,
  signal?: AbortSignal,
): Promise<GeneratedWorld> {
  const prompt = worldPrompt(request);
  const schema: z.ZodType<GeneratedWorld> =
    request.settings.structure === "open_sandbox" ? populatedWorldSchema : plottedWorldSchema;
  const { object } = await provider.generateObject({
    task: "world_bible",
    routing: { usageTier: modelUsageTierFromStop(request.settings.modelUsageStop) },
    system: prompt.system,
    messages: [{ role: "user", content: prompt.user }],
    schema,
    signal,
  });
  return object;
}

async function readNarration(events: ReturnType<ModelProvider["streamText"]>) {
  for await (const event of events) {
    if (event.type !== "done") continue;
    const text = event.text.trim();
    if (!text) break;
    return { text, modelId: event.modelId };
  }
  throw new ModelError("invalid_output", "The opening scene was empty");
}

/** Fixes slips that are not worth failing a whole world for. */
function tidy(world: GeneratedWorld, isOpenSandbox: boolean): GeneratedWorld {
  return {
    ...world,
    bible: isOpenSandbox ? { ...world.bible, hiddenPlot: null } : world.bible,
    npcs: uniqueByName(world.npcs),
    inventory: uniqueByName(world.inventory),
    factions: uniqueByName(world.factions),
  };
}

/** Names are unique per world ignoring case, so a repeat would fail the save. */
function uniqueByName<
  T extends z.infer<typeof newNpcSchema | typeof newItemSchema | typeof newFactionSchema>,
>(entries: T[]): T[] {
  const seen = new Set<string>();
  return entries.filter(({ name }) => {
    const key = name.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
