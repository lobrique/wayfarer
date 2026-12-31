import "server-only";
import type { CreateWorldRequest, WorldPreset } from "@/contracts";
import {
  castScopeNpcRange,
  describeCastScope,
  describeInspiredBy,
  describeSharedCoop,
  describeTwistReveal,
} from "@/contracts";
import type { GeneratedWorld } from "@/contracts/server";
import { encodePronouns } from "@/server/characters/pronouns";
import { describeSettings, gameMasterPrompt } from "./game-master";
import {
  describeOpeningSceneDiversity,
  describeWorldBibleCastDiversity,
} from "./opening-diversity";
import { FORWARD_LOOKING_CHOICES_RULE } from "@/server/choices/forward-looking-rule";

const PRESETS: Record<WorldPreset, string> = {
  low_magic_frontier:
    "Low-Magic Frontier: hard country at the edge of the map, where magic is rare, small and costly.",
  cyberpunk_noir:
    "Cyberpunk Noir: a rain-soaked city of implants, debts and corporate secrets, seen from street level.",
  deep_space_drift:
    "Deep-Space Drift: an ageing ship or station a long way from help, where air, fuel and trust run short.",
  modern_slice_of_life:
    "Modern Slice-of-Life: a present-day place with everyday stakes such as work, neighbours, family and rent.",
  starlight_academy:
    "Starlight Academy: a hilltop boarding school of traditions, cliques, midnight study halls, and rumors under a wide night sky. Romance is possible but never the only plot.",
  rose_hall_university:
    "Rose Hall University: an ivy campus of old roses, polite rivalries, faculty secrets, and feelings expressed in careful gestures.",
  arcane_collegium:
    "Arcane Collegium: a magic university where exams, rituals, and rival circles test competence and loyalty. Wonders are costly but everyday.",
  fake_dating_semester:
    "Fake Dating Semester: one term at a school or college where two people pretend to be a couple for pragmatic reasons—and feelings complicate the act.",
  shogun_academy:
    "Shogun Academy: a disciplined training academy of honor codes, ranked duels, mentors, and restraint that barely hides desire.",
  academy_of_houses:
    "Academy of Houses: a school split into rival houses with shared rituals, tournaments, dances, and shifting alliances.",
  qa_anime_courtyard:
    "QA test — Anime-influenced courtyard rom-com: a boarding academy where several classmates openly compete for the protagonist's attention. Trope-forward, warm and lightly comedic misunderstandings; romance stays fade-to-black with no explicit intimacy in prompts.",
  custom: "Blank canvas: no template. Take genre and setting from the premise.",
};

function describeCharacter({ character }: CreateWorldRequest): string {
  const pronouns = encodePronouns(character.pronouns);
  return [
    `Name: ${character.name}`,
    `Pronouns: ${pronouns}`,
    `Background: ${character.bio || "Not given. Leave room for the player to decide."}`,
    `Goal: ${character.goal || "Not stated yet"}`,
    `Fear: ${character.fear || "Not stated yet"}`,
    `Traits: ${character.traits.join(", ")}`,
  ].join("\n");
}

const PLOT_RULES = {
  open_sandbox: "This world has no background plot. Set hiddenPlot to null.",
  sandbox_with_plot:
    "Fill in hiddenPlot: what is really going on, who drives it, what happens next if nobody steps in, and clues the player could find.",
  focused_questline:
    "Fill in hiddenPlot with the truth behind the quest. The premise must state a clear goal the player already knows about.",
} as const;

export function worldPrompt(request: CreateWorldRequest, branchWorldLine: string | null = null) {
  const npcRange = castScopeNpcRange(request.castScope.castSize);
  const castDiversity = describeWorldBibleCastDiversity(request);
  return {
    system: `You design worlds for Wayfarer, a second-person interactive story game. Invent one world, ready for its opening scene.

Make it specific. Prefer one odd, concrete detail to three grand ones. Avoid stock fantasy names, chosen ones, amnesia and prophecies. Use only invented people and organisations.

What to return:
- title: copy exactly "${request.title}" (the player fixed this name). genre: a tag of 1 to 3 words.
- currentLocation: a place from bible.locations. currentTimeLabel: a day and time of day, for example "Day 1, dusk".
- playerStatus: the player character's physical condition or circumstances, in a few words.
- bible: premise, setting, 3 to 6 hard rules and 3 to 6 locations.
- npcs: ${npcRange.min} to ${npcRange.max} people the player character already knows or will meet in the opening scene. role is their job and how they come across, for example "Ferry captain, dry and unhurried". Give each at least one secret fact holding their agenda.
- inventory: 2 to 5 things the player character plausibly carries. factions: 1 to 3 groups with a stake in this place.
- Every name is unique within its list, and no NPC shares the player character's name.
- Scores run from -10 to +10. Strangers and unknown groups start at 0.

Secrets:
- Only hiddenPlot and facts with isSecret set to true are hidden from the player. The player can see everything else, or meets it in the first scene.
- Never state or hint at the hidden plot or a secret fact anywhere else, including titles, roles, item descriptions, faction notes, location descriptions, the premise and the rules.
- ${PLOT_RULES[request.settings.structure]}

World settings:
${describeSettings(request.settings)}${
      castDiversity
        ? `

${castDiversity}`
        : ""
    }`,
    user: `Template: ${PRESETS[request.preset]}

Player character:
${describeCharacter(request)}

${
  request.openingPremise
    ? `The player locked in this opening premise before world generation. Use it as bible.premise, refined but not replaced:\n${request.openingPremise}`
    : "Opening premise from the player: None. Surprise them with a fitting premise."
}

Central conflict (player-visible; weave into bible.rules and opening pressure, do not spoil hiddenPlot):
${request.centralConflict}${
      describeInspiredBy(request.inspiredBy) ? `\n\n${describeInspiredBy(request.inspiredBy)}` : ""
    }${branchWorldLine ? `\n\n${branchWorldLine}` : ""}${
      describeCastScope(request.castScope) ? `\n\n${describeCastScope(request.castScope)}` : ""
    }${
      describeSharedCoop(request.sharedCoop) ? `\n\n${describeSharedCoop(request.sharedCoop)}` : ""
    }${
      describeTwistReveal(request.settings) ? `\n\n${describeTwistReveal(request.settings)}` : ""
    }`,
  };
}

/**
 * What the opening scene is written from. The hidden plot and secret facts are
 * left out, so the first scene cannot give away what its writer never saw.
 */
function openingBrief(request: CreateWorldRequest, world: GeneratedWorld): string {
  const { bible } = world;
  return `World: ${world.title} (${world.genre})
Premise: ${bible.premise}
Setting: ${bible.setting}
Rules:
${bible.rules.map((rule) => `- ${rule}`).join("\n")}
Locations:
${bible.locations.map(({ name, description }) => `- ${name}: ${description}`).join("\n")}

Player character:
${describeCharacter(request)}
Condition: ${world.playerStatus}
Carrying: ${world.inventory.map((item) => `${item.name} (${item.quantity})`).join(", ")}

People:
${world.npcs
  .map((npc) => {
    const known = npc.knownFacts.filter((fact) => !fact.isSecret).map((fact) => fact.text);
    return `- ${npc.name}, ${npc.role}. ${npc.relationshipLabel} to the player. ${known.join(" ")}`.trim();
  })
  .join("\n")}
Groups:
${world.factions.map((faction) => `- ${faction.name}: ${faction.standingLabel}. ${faction.notes}`.trim()).join("\n")}

The story opens at ${world.currentLocation}, ${world.currentTimeLabel}.`;
}

export function openingPrompt(request: CreateWorldRequest, world: GeneratedWorld) {
  const openingDiversity = describeOpeningSceneDiversity(request.settings, request.preset);
  return {
    system: `${gameMasterPrompt(request.settings)}

${openingBrief(request, world)}`,
    user: `Write the opening scene. The player has not acted yet, so put them in the place, let something happen that asks for a response, and stop there. Bring in at least one of the people above and introduce nobody else by name. Do not give or change any items. Return only the story as plain paragraphs separated by blank lines, with no heading, markup or list of choices.

${openingDiversity}`,
  };
}

export function choicesPrompt(request: CreateWorldRequest, world: GeneratedWorld, opening: string) {
  return {
    system: `${gameMasterPrompt(request.settings)}

${openingBrief(request, world)}`,
    user: `This opening scene has just been shown to the player:

${opening}

Return the 3 or 4 choices the player sees next. Each choice must follow only from what happens in this scene — same people, place, and tensions. Do not invent a different location, hangover beat, or situation that the narration did not set up. Each is one short sentence that starts with a verb and can be done right now. This is the starting point, so nothing in the world has changed yet.
${FORWARD_LOOKING_CHOICES_RULE}
Ignore any lettered or numbered option list if it appeared in the narration; the buttons are generated here.
For isRisky true, include riskReason (1–2 in-world sentences). Set riskReason to an empty string when isRisky is false.`,
  };
}
