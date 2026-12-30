import "server-only";
import type { z } from "zod";
import {
  emptyStateDiff,
  type ActionCheck,
  type GeneratedWorld,
  type SceneOutcome,
} from "@/contracts/server";
import { teaserFromFirstSentence } from "@/lib/teaser-from-narrative";
import {
  ModelError,
  type ModelObjectRequest,
  type ModelObjectResult,
  type ModelProvider,
  type ModelRequest,
  type ModelStreamEvent,
  type ModelTask,
  type ModelTextResult,
} from "./provider";

export const FAKE_MODEL_ID = "fake/deterministic";

/**
 * Answers one task. Return a string for text tasks or a plain object for object
 * tasks, or throw a `ModelError` to simulate a failure. `callIndex` counts calls
 * to that task from 0, so a test can fail the first call and pass the second.
 */
export type FakeResponder = (request: ModelRequest, callIndex: number) => unknown;

export interface FakeModelProvider extends ModelProvider {
  /** Every request received, in order. */
  readonly calls: readonly ModelRequest[];
}

const lastUserMessage = (request: ModelRequest) =>
  request.messages.findLast((message) => message.role === "user")?.content ?? "";

const RISKY =
  /\b(sneak|steal|pick the lock|lockpick|fight|attack|bluff|lie|persuade|threaten|climb|chase)\b/i;
const SPOKEN = /\b(ask|tell|say|talk|persuade|bluff|lie|threaten|greet)\b|["“]/i;

const TAKES_ITEM = /^Player action: .*\bpick up\b/im;

const OPENING = /\bopening scene\b/i;

const fakeWorld: GeneratedWorld = {
  title: "The Lantern Road",
  genre: "Frontier fantasy",
  currentLocation: "Harrow's Rest",
  currentTimeLabel: "Day 1, evening",
  playerStatus: "Road-weary but unhurt",
  bible: {
    premise: "A trade road reopens after ten closed years, and not everyone wants it open.",
    setting: "A single packed-dirt road through hill country, with one inn per day's walk.",
    rules: ["Magic is rare, small and always leaves a mark.", "News travels at walking pace."],
    locations: [
      { name: "Harrow's Rest", description: "A low stone inn with a well that never freezes." },
      { name: "The Tollhouse", description: "Two rooms, a barred gate and a ledger." },
    ],
    hiddenPlot: {
      truth: "The road was closed to hide a mass grave under the tollhouse.",
      antagonist: "Warden Oske, who signed the order and wants the ledger burned.",
      developments: ["The ledger goes missing.", "The tollhouse burns."],
      clues: ["Fresh mortar on old stone.", "Ten years of blank ledger pages."],
    },
  },
  npcs: [
    {
      name: "Bettany Harrow",
      role: "Innkeeper",
      relationshipScore: 0,
      relationshipLabel: "Stranger",
      knownFacts: [
        { text: "You arrived on foot, alone.", isSecret: false },
        { text: "Wants the road closed again. Speaks in short, dry sentences.", isSecret: true },
      ],
    },
  ],
  inventory: [
    { name: "Travel Papers", description: "Stamped twice.", quantity: 1, isKeyItem: true },
  ],
  factions: [
    { name: "Road Wardens", score: 0, standingLabel: "Unknown", notes: "They keep the gates." },
  ],
};

const defaultResponders: Record<ModelTask, FakeResponder> = {
  world_bible: () => fakeWorld,

  action_check: (request): ActionCheck => {
    const action = lastUserMessage(request);
    return {
      roll: RISKY.test(action)
        ? {
            attempt: action.slice(0, 120),
            dc: 13,
            isKeyMoment: true,
            rollTag: "stealth",
            traits: [],
            item: null,
            npc: null,
            faction: null,
          }
        : null,
      sceneKind: SPOKEN.test(action) ? "dialogue" : "exploration",
      isPivotal: false,
    };
  },

  narration: (request) =>
    [
      OPENING.test(lastUserMessage(request))
        ? "You duck under the lintel at Harrow's Rest with an hour of road mud on your boots. The common room smells of onions and wet wool."
        : `You commit to it: ${lastUserMessage(request).slice(0, 200) || "you look around"}.`,
      "Rain ticks against the shutters. Across the room a chair scrapes back, and the talk stops.",
      "The innkeeper sets down her cloth and waits to see what you do next.",
    ].join("\n\n"),

  scene_outcome: (request): SceneOutcome => ({
    npcsInScene: [],
    choices: [
      { text: "Ask the innkeeper who just stood up.", isRisky: false, riskReason: "" },
      {
        text: "Meet the stranger's eye and hold it.",
        isRisky: true,
        riskReason:
          "The room goes quiet; backing down later may cost you more than the stare wins.",
      },
      { text: "Take the stairs before anyone speaks.", isRisky: false, riskReason: "" },
    ],
    stateDiff: {
      ...emptyStateDiff(),
      timeLabel: "Day 1, night",
      itemsGained: TAKES_ITEM.test(lastUserMessage(request))
        ? [{ name: "Bent Coin", description: "Cut twice.", quantity: 1, isKeyItem: false }]
        : [],
    },
  }),

  summary: () =>
    "You reached Harrow's Rest on foot and drew attention in the common room before the first night was out.",

  library_teaser: (request) => teaserFromFirstSentence(lastUserMessage(request)),

  play_recap: (request) => {
    const narrative = /Latest scene:\n\n([\s\S]+)/.exec(lastUserMessage(request))?.[1] ?? "";
    const summary =
      /Story so far[^\n]*:\n([\s\S]*?)\n\nLatest scene:/.exec(lastUserMessage(request))?.[1] ?? "";
    const place = /Place: (.+)/.exec(lastUserMessage(request))?.[1] ?? "where you left off";
    const hook =
      summary.trim() ||
      narrative
        .trim()
        .split("\n")
        .find((line) => line.trim())
        ?.trim() ||
      "You pick up the thread of the story.";
    return `You are back in ${place}. ${hook}`.slice(0, 500);
  },

  custom_trait: (request) => {
    const type = /Trait type: (strength|flaw)/.exec(lastUserMessage(request))?.[1] ?? "strength";
    const hint = /Player hint: (.+)/.exec(lastUserMessage(request))?.[1];
    const name = hint?.slice(0, 24) || (type === "strength" ? "Ink-Stained" : "Stage-Fright");
    return {
      name,
      rollTags: type === "strength" ? ["knowledge"] : ["persuasion"],
      npcReaction: "People remember meeting someone like you.",
      downside: "The story finds ways to lean on this trait.",
    };
  },

  tone_preview: (request) => {
    const tone = /Tone to demonstrate: (.+)/.exec(lastUserMessage(request))?.[1] ?? "literary";
    return {
      sample: `You pause at the threshold, weighing the ${tone.toLowerCase()} hush of the room.\n\nYou take one slow breath and step inside, ready for whatever detail the story offers next.`,
    };
  },

  premise_preview: (request) => {
    const tripleSlot = /Triple option (\d) of 3, hookType: (\w+)/.exec(lastUserMessage(request));
    if (tripleSlot) {
      const index = Number(tripleSlot[1]);
      const hookType = tripleSlot[2];
      const cards = [
        {
          label: "Borrowed Notes",
          premise: "Your new study partner marks your drafts in red until you mark theirs back.",
          centralConflict: "Competition and attraction want the same evenings before finals week.",
        },
        {
          label: "After Hours",
          premise: "The library lets you stay late, but so does the person you were told to avoid.",
          centralConflict: "Reputation and desire bargain over every shared doorway after curfew.",
        },
        {
          label: "Quiet Ledger",
          premise: "Someone leaves corrected proofs on your desk with no name, only a wax seal.",
          centralConflict:
            "Gratitude and curiosity tug against the safety of not knowing who helps.",
        },
      ] as const;
      const card = cards[(index - 1) % cards.length]!;
      return { hookType, ...card };
    }
    return {
      variant: "single" as const,
      hookType: "outsider_arrival",
      centralConflict: "You must earn trust before the town shares what it knows.",
      premise:
        "The ferry brings you in after dusk, and every lantern dims when you ask directions.",
    };
  },

  premise_polish: (request) => {
    const draft = /Player's draft premise:\n([\s\S]+)/.exec(lastUserMessage(request))?.[1]?.trim();
    return {
      premise: draft ? `${draft} The detail holds until morning.` : "A bell rings under the lake.",
    };
  },
};

/**
 * A provider that needs no keys and gives the same answer to the same request.
 * Pass responders to script a task: `createFakeModelProvider({ summary: () => "..." })`.
 */
export function createFakeModelProvider(
  overrides: Partial<Record<ModelTask, FakeResponder>> = {},
): FakeModelProvider {
  const responders = { ...defaultResponders, ...overrides };
  const calls: ModelRequest[] = [];

  function respond(request: ModelRequest): unknown {
    if (request.signal?.aborted) throw new ModelError("aborted", "The request was aborted");
    const callIndex = calls.filter((call) => call.task === request.task).length;
    calls.push(request);
    return responders[request.task](request, callIndex);
  }

  function respondWithText(request: ModelRequest): ModelTextResult {
    const text = respond(request);
    if (typeof text !== "string") {
      throw new TypeError(`The fake "${request.task}" responder must return a string`);
    }
    return { text, modelId: FAKE_MODEL_ID, usage: usageFor(request, text) };
  }

  return {
    calls,

    async generateText(request) {
      return respondWithText(request);
    },

    async generateObject<Schema extends z.ZodType>(
      request: ModelObjectRequest<Schema>,
    ): Promise<ModelObjectResult<z.output<Schema>>> {
      let failure: z.ZodError | undefined;
      for (let attempt = 0; attempt < 2; attempt++) {
        const output = respond(request);
        const parsed = request.schema.safeParse(output);
        if (parsed.success) {
          return {
            object: parsed.data,
            modelId: FAKE_MODEL_ID,
            usage: usageFor(request, JSON.stringify(output)),
          };
        }
        failure = parsed.error;
      }
      throw new ModelError("invalid_output", `Malformed "${request.task}" output`, {
        cause: failure,
      });
    },

    async *streamText(request): AsyncGenerator<ModelStreamEvent> {
      const result = respondWithText(request);
      for (const word of result.text.match(/\S+\s*/g) ?? []) {
        if (request.signal?.aborted) throw new ModelError("aborted", "The request was aborted");
        yield { type: "delta", text: word };
      }
      yield { type: "done", ...result };
    },
  };
}

function usageFor(request: ModelRequest, output: string) {
  const input = request.system + request.messages.map((message) => message.content).join("");
  return {
    inputTokens: Math.ceil(input.length / 4),
    outputTokens: Math.ceil(output.length / 4),
  };
}
