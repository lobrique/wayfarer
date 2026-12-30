import "server-only";
import type { Choice, RollResult } from "@/contracts";
import { emptyStateDiff, type StateDiff, type WorldSnapshot } from "@/contracts/server";
import { poolTraitByName } from "@/features/creator/trait-pools";
import type {
  CharacterRow,
  CharacterTraitRow,
  FactionRow,
  InventoryItemRow,
  NpcRow,
  SceneRow,
  WorldRow,
} from "@/db/schema";

export interface WorldFixture {
  world: WorldRow;
  character: CharacterRow;
  characterTraits: CharacterTraitRow[];
  npcs: NpcRow[];
  inventory: InventoryItemRow[];
  factions: FactionRow[];
  scenes: SceneRow[];
}

// Readable, stable ids: the first group says what the row is.
const id = (kind: string, n: number) =>
  `${kind.padEnd(8, "0")}-0000-4000-8000-${String(n).padStart(12, "0")}`;

const WORLD_ID = id("a", 1);
const CHARACTER_ID = id("9", 1);
const TRAIT_OBSERVANT = id("e", 1);
const TRAIT_SILVER = id("e", 2);
const TRAIT_HEAVY = id("e", 3);
const MARA = id("b", 1);
const DUNSTAN = id("b", 2);
const QUILL = id("b", 3);
const CHAIN = id("c", 1);
const MARKS = id("c", 2);
const LAMP = id("c", 3);
const KEY = id("c", 4);
const SALVE = id("c", 5);
const DOCKS = id("d", 1);
const TOLL_OFFICE = id("d", 2);

const at = (minutes: number) => new Date(Date.UTC(2026, 0, 10, 19, minutes));

const beforeTurn1: WorldSnapshot = {
  world: {
    currentLocation: "Pell's Landing",
    currentTimeLabel: "Day 1, late afternoon",
    rollingSummary: "",
    turnCount: 0,
    endedAt: null,
    endedReason: null,
  },
  player: { currentStatus: "Footsore, otherwise well" },
  npcs: [
    {
      id: MARA,
      name: "Mara Pell",
      role: "Ferry-keeper",
      relationshipScore: 0,
      relationshipLabel: "Stranger",
      lastInteraction: null,
      knownFacts: [
        {
          text: "Clipped, practical, never answers a question the first time. Wants to know who drowned her brother.",
          isSecret: true,
        },
      ],
      isActive: true,
    },
  ],
  inventory: [
    {
      id: CHAIN,
      name: "Surveyor's Chain",
      description: "Sixty-six feet of iron links, two of them replaced with wire.",
      quantity: 1,
      isKeyItem: false,
      isUsable: false,
      useEffect: null,
    },
    {
      id: MARKS,
      name: "Silver Marks",
      description: "Thin river coinage, stamped with a heron.",
      quantity: 14,
      isKeyItem: false,
      isUsable: false,
      useEffect: null,
    },
    {
      id: LAMP,
      name: "Hooded Lamp",
      description: "Tin, with a slide that shuts out all but a sliver of light.",
      quantity: 1,
      isKeyItem: false,
      isUsable: false,
      useEffect: null,
    },
    {
      id: SALVE,
      name: "Tin Salve",
      description: "A sour-smelling paste in a twist of wax paper.",
      quantity: 2,
      isKeyItem: false,
      isUsable: true,
      useEffect: "restore_condition",
    },
  ],
  factions: [
    {
      id: DOCKS,
      name: "Docks",
      score: 0,
      standingLabel: "Unknown",
      notes: "Boat crews and loaders. They settle their own disputes.",
    },
    {
      id: TOLL_OFFICE,
      name: "River Toll Office",
      score: 0,
      standingLabel: "Unknown",
      notes: "Collects on every hull that passes the landing.",
    },
  ],
};

const update = <T extends { id: string }>(rows: T[], rowId: string, change: Partial<T>): T[] =>
  rows.map((row) => (row.id === rowId ? { ...row, ...change } : row));

const beforeTurn2: WorldSnapshot = {
  ...beforeTurn1,
  world: { ...beforeTurn1.world, turnCount: 1 },
  npcs: [
    {
      ...beforeTurn1.npcs[0]!,
      relationshipScore: 1,
      relationshipLabel: "Wary",
      lastInteraction: "Told you the river has dropped a foot a day since spring.",
      knownFacts: [
        ...beforeTurn1.npcs[0]!.knownFacts,
        { text: "You are a surveyor and can read a waterline.", isSecret: false },
      ],
    },
    {
      id: DUNSTAN,
      name: "Dunstan Orr",
      role: "Toll clerk",
      relationshipScore: 0,
      relationshipLabel: "Stranger",
      lastInteraction: null,
      knownFacts: [
        {
          text: "Fussy and over-precise. Has been altering the depth ledger under orders and is frightened.",
          isSecret: true,
        },
      ],
      isActive: true,
    },
  ],
};

const beforeTurn3: WorldSnapshot = {
  ...beforeTurn2,
  world: {
    ...beforeTurn2.world,
    turnCount: 2,
    currentLocation: "River Toll Office",
    currentTimeLabel: "Day 1, dusk",
  },
  npcs: update(beforeTurn2.npcs, DUNSTAN, {
    relationshipScore: 1,
    relationshipLabel: "Nervous ally",
    lastInteraction: "Let you read the depth ledger while he looked out of the window.",
    knownFacts: [
      ...beforeTurn2.npcs[1]!.knownFacts,
      { text: "You noticed the scraped-out figures in his ledger.", isSecret: false },
    ],
  }),
};

const beforeTurn4: WorldSnapshot = {
  ...beforeTurn3,
  world: {
    ...beforeTurn3.world,
    turnCount: 3,
    currentLocation: "Toll Boathouse",
    currentTimeLabel: "Day 1, near midnight",
  },
  player: { currentStatus: "Left palm cut, bound with a strip of shirt" },
  inventory: [
    ...beforeTurn3.inventory,
    {
      id: KEY,
      name: "Brass Key",
      description: "Long-shanked, with a sluice gate engraved on the bow.",
      quantity: 1,
      isKeyItem: true,
      isUsable: false,
      useEffect: null,
    },
  ],
  factions: update(beforeTurn3.factions, TOLL_OFFICE, {
    score: -2,
    standingLabel: "Suspicious",
    notes: "Collects on every hull that passes the landing. Someone saw you leave their boathouse.",
  }),
};

const beforeTurn5: WorldSnapshot = {
  ...beforeTurn4,
  world: {
    ...beforeTurn4.world,
    turnCount: 4,
    currentLocation: "Pell's Landing",
    currentTimeLabel: "Day 2, first light",
  },
  npcs: [
    ...update(beforeTurn4.npcs, MARA, {
      relationshipScore: 3,
      relationshipLabel: "Trusting",
      lastInteraction: "Recognised the key as one her brother carried.",
      knownFacts: [
        ...beforeTurn4.npcs[0]!.knownFacts,
        { text: "You took the brass key from the toll boathouse.", isSecret: false },
      ],
    }),
    {
      id: QUILL,
      name: "Sister Quill",
      role: "Hedge-healer",
      relationshipScore: 1,
      relationshipLabel: "Friendly",
      lastInteraction: "Stitched your palm and took four marks for it.",
      knownFacts: [
        { text: "Your hand was cut on toll-office glass.", isSecret: false },
        {
          text: "Talks to patients as if they were livestock. Pulled Mara's brother from the water and saw rope marks.",
          isSecret: true,
        },
      ],
      isActive: true,
    },
  ],
  inventory: update(beforeTurn4.inventory, MARKS, { quantity: 10 }),
  factions: update(beforeTurn4.factions, DOCKS, { score: 1, standingLabel: "Tolerated" }),
};

const STORY_SO_FAR =
  "You came down to Pell's Landing to survey the river and found the ferries aground. The toll office's depth ledger has been altered to hide how fast the water is falling. You broke into their boathouse and took a brass key that once belonged to Mara Pell's drowned brother. It is cut for the upper sluice, a day's walk upstream.";

const current: WorldSnapshot = {
  ...beforeTurn5,
  world: {
    ...beforeTurn5.world,
    rollingSummary: STORY_SO_FAR,
    turnCount: 5,
    currentLocation: "The Upper Sluice",
    currentTimeLabel: "Day 2, dusk",
  },
  player: { currentStatus: "Stitched palm, wrenched shoulder" },
};

function scene(
  turnNumber: number,
  turn: {
    userAction: string | null;
    roll?: RollResult;
    narrativeText: string;
    choices: Omit<Choice, "id">[];
    diff: Partial<StateDiff>;
    stateBefore: WorldSnapshot | null;
  },
): SceneRow {
  return {
    id: id("e", turnNumber),
    worldId: WORLD_ID,
    turnNumber,
    requestId: id("f", turnNumber),
    userAction: turn.userAction,
    rngResult: turn.roll ?? null,
    narrativeText: turn.narrativeText,
    choices: turn.choices.map((choice, index) => ({ id: String(index + 1), ...choice })),
    stateDiff: { ...emptyStateDiff(), ...turn.diff },
    stateBefore: turn.stateBefore,
    modelUsed: "fixture",
    imageUrl: null,
    visualPrompt: null,
    createdAt: at(turnNumber * 4),
  };
}

const scenes: SceneRow[] = [
  scene(0, {
    userAction: null,
    stateBefore: null,
    narrativeText: `Pell's Landing smells of hot tar and river mud, and there is far too much of the mud. Three ferries sit on it at slack angles, their ropes hanging loose. Your chain has rubbed a raw line across your shoulder since the ridge.

A woman in oilskins is scraping weed from the nearest hull. She has seen you. She keeps scraping. Up the bank, a lamp is already lit in the window of the River Toll Office, though the sun has an hour left in it.`,
    choices: [
      { text: "Ask the woman why the ferries are aground.", isRisky: false },
      { text: "Walk out on the mud and measure the old waterline.", isRisky: false },
      { text: "Go up to the toll office and introduce yourself.", isRisky: false },
    ],
    diff: {},
  }),
  scene(1, {
    userAction: "Ask the woman why the ferries are aground.",
    stateBefore: beforeTurn1,
    narrativeText: `"They're boats," she says. "They like water." The scraper goes twice more along the plank before she nods at the piling beside you. Someone has cut notches in it, one below another, each a hand's width down. "Foot a day since spring. You're the one with the chain. You tell me."

Her name is Mara Pell, and the landing was her grandfather's. When you ask who else keeps a record, she points the scraper up the bank. "Dunstan Orr writes it all in a book. His book says the river's fine."`,
    choices: [
      { text: "Talk the clerk into showing you his ledger.", isRisky: true },
      { text: "Ask Mara who cut the notches.", isRisky: false },
      { text: "Take your own reading against the piling.", isRisky: false },
      { text: "Offer to help her finish the hull.", isRisky: false },
    ],
    diff: {
      npcsAdded: [
        {
          name: "Dunstan Orr",
          role: "Toll clerk",
          relationshipScore: 0,
          relationshipLabel: "Stranger",
          knownFacts: beforeTurn2.npcs[1]!.knownFacts,
        },
      ],
      npcsUpdated: [
        {
          name: "Mara Pell",
          newName: null,
          relationshipDelta: 1,
          relationshipLabel: "Wary",
          lastInteraction: "Told you the river has dropped a foot a day since spring.",
          factsLearned: [{ text: "You are a surveyor and can read a waterline.", isSecret: false }],
          isActive: null,
        },
      ],
    },
  }),
  scene(2, {
    userAction: "Talk the clerk into showing you his ledger.",
    stateBefore: beforeTurn2,
    roll: {
      attempt: "Talk the clerk into showing you his ledger",
      d20: 14,
      modifiers: [{ source: "trait", label: "Silver-Tongued", value: 2 }],
      total: 16,
      dc: 16,
      tier: "clean_success",
    },
    narrativeText: `You tell Dunstan Orr that a survey without the official depths would be an insult to whoever kept them. He straightens his cuffs. He straightens the ledger. Then he turns it to face you and becomes very interested in the window.

The columns are beautiful. They are also wrong: under this month's figures the paper is thin and furred where a blade has scraped the old ones away. "The boathouse is locked at eight," he says to the glass, too quickly, when you have not asked about the boathouse at all.`,
    choices: [
      { text: "Wait for dark and slip into the boathouse.", isRisky: true },
      { text: "Ask Dunstan who told him to change the numbers.", isRisky: true },
      { text: "Thank him and take what you saw to Mara.", isRisky: false },
    ],
    diff: {
      location: "River Toll Office",
      timeLabel: "Day 1, dusk",
      npcsUpdated: [
        {
          name: "Dunstan Orr",
          newName: null,
          relationshipDelta: 1,
          relationshipLabel: "Nervous ally",
          lastInteraction: "Let you read the depth ledger while he looked out of the window.",
          factsLearned: [
            { text: "You noticed the scraped-out figures in his ledger.", isSecret: false },
          ],
          isActive: null,
        },
      ],
    },
  }),
  scene(3, {
    userAction: "Wait for dark and slip into the boathouse.",
    stateBefore: beforeTurn3,
    roll: {
      attempt: "Slip into the toll boathouse unseen",
      d20: 11,
      modifiers: [],
      total: 11,
      dc: 13,
      tier: "mixed_success",
    },
    narrativeText: `The back window gives on the second push, and so does a pane of it. Glass opens your left palm from thumb to wrist. You stand in the dark with your fist shut tight and count to sixty before you let the lamp show a finger of light.

There is no boat. There are shovels, a barrow, and grey clay still wet on both, a kind you have not seen anywhere along this bank. On a nail by the door hangs a long brass key with a sluice gate engraved on the bow. You have it in your pocket when a voice outside says, "Who's got a light in there?" You go out the way you came, and someone sees your back.`,
    choices: [
      { text: "Show Mara the key before anyone comes asking.", isRisky: false },
      { text: "Double back and find out whose voice it was.", isRisky: true },
      { text: "Find someone to stitch your hand quietly.", isRisky: false },
    ],
    diff: {
      location: "Toll Boathouse",
      timeLabel: "Day 1, near midnight",
      playerStatus: "Left palm cut, bound with a strip of shirt",
      itemsGained: [
        {
          name: "Brass Key",
          description: "Long-shanked, with a sluice gate engraved on the bow.",
          quantity: 1,
          isKeyItem: true,
        },
      ],
      factionsUpdated: [
        {
          name: "River Toll Office",
          scoreDelta: -2,
          standingLabel: "Suspicious",
          notes:
            "Collects on every hull that passes the landing. Someone saw you leave their boathouse.",
        },
      ],
    },
  }),
  scene(4, {
    userAction: "Show Mara the key before anyone comes asking.",
    stateBefore: beforeTurn4,
    narrativeText: `Mara does not touch it at first. She fetches Sister Quill, who sews your palm at the kitchen table with her knee on your wrist and takes four marks for the trouble. Only when the thread is cut does Mara pick up the key.

"Tam carried this," she says. "My brother. They told me it went into the river with him." Two loaders have come to stand in the doorway, caps on, saying nothing. One of them moves the bench so you can sit nearer the stove. "It's for the upper sluice," Mara says. "A day's walk. Nobody's worked it in twenty years."`,
    choices: [
      { text: "Walk up to the sluice and try the key.", isRisky: true },
      { text: "Ask Sister Quill what she knows about Tam.", isRisky: false },
      { text: "Ask the loaders what the crews have seen upstream.", isRisky: false },
      { text: "Return the key to its nail before it is missed.", isRisky: true },
    ],
    diff: {
      location: "Pell's Landing",
      timeLabel: "Day 2, first light",
      npcsAdded: [
        {
          name: "Sister Quill",
          role: "Hedge-healer",
          relationshipScore: 1,
          relationshipLabel: "Friendly",
          knownFacts: beforeTurn5.npcs[2]!.knownFacts,
        },
      ],
      npcsUpdated: [
        {
          name: "Mara Pell",
          newName: null,
          relationshipDelta: 2,
          relationshipLabel: "Trusting",
          lastInteraction: "Recognised the key as one her brother carried.",
          factsLearned: [
            { text: "You took the brass key from the toll boathouse.", isSecret: false },
          ],
          isActive: null,
        },
      ],
      itemsLost: [{ name: "Silver Marks", quantity: 4 }],
      factionsUpdated: [{ name: "Docks", scoreDelta: 1, standingLabel: "Tolerated", notes: null }],
    },
  }),
  scene(5, {
    userAction: "Walk up to the sluice and try the key.",
    stateBefore: beforeTurn5,
    roll: {
      attempt: "Open the sluice-house door",
      d20: 4,
      modifiers: [{ source: "item", label: "Brass Key", value: 2 }],
      total: 6,
      dc: 16,
      tier: "clean_failure",
    },
    narrativeText: `The key goes in. It turns a quarter of the way and stops. You lean on it, then put your shoulder to the door, and something in the shoulder shifts that should not. The door does not. New iron shows at the edge of the frame: a second bolt, set from the inside.

So the sluice-house is not abandoned. Behind it the river stands high and brown against a wall of fresh grey clay, and there are cart tracks in the mud, two days old at most. A shutter opens above you. "Landing's that way," a man says. He is holding a crossbow in the manner of someone who would rather not.`,
    choices: [
      {
        text: "Hold up your chain and say you are here to survey the wall.",
        isRisky: true,
        riskReason:
          "He has a crossbow and you are alone at the sluice; a wrong word could turn him into a witness—or a shooter.",
      },
      { text: "Ask him who pays him to sit up there.", isRisky: false },
      { text: "Back away and count the cart tracks as you go.", isRisky: false },
      { text: "Run for the cover of the clay wall.", isRisky: true },
    ],
    diff: {
      location: "The Upper Sluice",
      timeLabel: "Day 2, dusk",
      playerStatus: "Stitched palm, wrenched shoulder",
    },
  }),
];

const withWorld = <T>(rows: T[]) => rows.map((row) => ({ ...row, worldId: WORLD_ID }));

/** A realistic world five turns in: three rolls with different outcomes, and secrets on both sides. */
export const pellsLanding: WorldFixture = {
  world: {
    id: WORLD_ID,
    title: "Low Water at Pell's Landing",
    preset: "low_magic_frontier",
    genre: "Low-magic frontier",
    tone: "Grounded & Literary",
    readingLevel: "literary",
    structure: "sandbox_with_plot",
    consequences: "realistic",
    toneCustom: null,
    turnLength: "snappy",
    turnLengthAdaptive: false,
    rngFrequency: "key_moments",
    tapToRoll: false,
    modelUsageStop: "balanced",
    undoUsedThisTurn: false,
    mechanicsMode: "full_rpg",
    storyMode: "both",
    heatLevel: "fade_to_black",
    romancePacing: "steady",
    loveInterestMode: "single",
    playerRomancePairing: "man_with_woman_only",
    npcRomancePairing: "woman_woman_and_man_woman_only",
    twistRevealMode: "sealed",
    twistRevealEarn: "discovery_first",
    twistRevealNote: "",
    magicTechLevel: 22,
    centralConflict: "The river is vanishing and nobody official will admit why.",
    worldBible: {
      premise:
        "A surveyor arrives at a river landing whose river is disappearing, and nobody official will admit it.",
      setting:
        "A mud-banked trading river in thinly settled country. Law is whoever collects the toll.",
      rules: [
        "Magic is folk practice: charms sometimes work, slowly, and never on command.",
        "Travel is on foot or by water. News is as fast as the person carrying it.",
        "Wounds take days to heal and are remembered.",
      ],
      locations: [
        {
          name: "Pell's Landing",
          description: "Three grounded ferries and a dozen houses on stilts.",
        },
        {
          name: "River Toll Office",
          description: "A tidy timber office with the only glass windows in town.",
        },
        { name: "Toll Boathouse", description: "Locked at eight. Smells of clay, not of boats." },
        {
          name: "The Upper Sluice",
          description: "An old stone gate a day upstream, newly bolted from inside.",
        },
      ],
      hiddenPlot: {
        truth:
          "The toll master is damming the river to expose a silver seam in its bed, and plans to buy the landing for nothing once it fails.",
        antagonist:
          "Toll Master Aldous Venn, who wants the seam registered before the harvest court sits.",
        developments: [
          "The last deep channel closes and the Docks crews start to leave.",
          "Venn makes Mara an offer for the landing.",
          "The clay dam starts to fail, with the town below it.",
        ],
        clues: [
          "Grey clay on the boathouse shovels.",
          "Scraped figures in the depth ledger.",
          "Rope marks on Tam Pell's wrists.",
        ],
      },
    },
    ...current.world,
    endedAt: null,
    titleSeed: 1_482_736_441,
    bannerSeed: 2_039_184_225,
    illustrationsEnabled: false,
    lastPlayedAt: at(20),
    lastOpenedAt: null,
    recapCache: null,
    lastTeaser: "",
    deletedAt: null,
    userId: "primary",
    createdAt: at(0),
    updatedAt: at(20),
  },
  character: {
    id: CHARACTER_ID,
    worldId: WORLD_ID,
    name: "Ines Corrow",
    bio: "A surveyor who left the capital's map office after correcting a border someone important preferred wrong.",
    pronouns: "she/her",
    goal: "",
    fear: "",
    fortunePoints: 0,
    coinBalance: 12,
    currentStatus: current.player.currentStatus,
  },
  characterTraits: (["Observant", "Silver-Tongued", "Heavy-Handed"] as const).map((name, index) => {
    const pool = poolTraitByName(name)!;
    const ids = [TRAIT_OBSERVANT, TRAIT_SILVER, TRAIT_HEAVY] as const;
    return {
      id: ids[index]!,
      characterId: CHARACTER_ID,
      traitId: pool.id,
      name: pool.name,
      type: pool.type,
      rollTags: [...pool.rollTags],
      modifier: pool.modifier,
      npcReaction: pool.npcReaction,
      downside: pool.downside,
      isCustom: false,
    } satisfies CharacterTraitRow;
  }),
  npcs: withWorld(current.npcs).map((npc) => {
    const tintByName: Record<string, number> = {
      "Mara Pell": 0,
      "Dunstan Orr": 1,
      "Sister Quill": 2,
    };
    const isMara = npc.name === "Mara Pell";
    const isDunstan = npc.name === "Dunstan Orr";
    return {
      ...npc,
      coreTraits: null,
      appearancePrompt: null,
      referenceImageUrl: null,
      colorIndex: tintByName[npc.name] ?? 3,
      whoSummary: isMara
        ? "Ferry-keeper at Pell's Landing; the river is her family's business."
        : `${npc.role}.`,
      inScene: isMara,
      isLoveInterest: isMara,
      affectionScore: isMara ? 4 : 0,
      jealousyScore: isMara ? 1 : 0,
      factionName: isMara ? "Docks" : isDunstan ? "River Toll Office" : null,
    };
  }),
  inventory: withWorld(current.inventory).map((item) => ({
    ...item,
    isUsable: item.isUsable ?? false,
    useEffect: item.useEffect ?? null,
  })),
  factions: withWorld(current.factions),
  scenes,
};
