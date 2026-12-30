import type { WorldPreset } from "@/contracts";
import type { RollTag, TraitType } from "@/contracts/traits";

export interface PoolTrait {
  readonly id: string;
  readonly name: string;
  readonly type: TraitType;
  readonly rollTags: readonly RollTag[];
  readonly modifier: 2 | -2;
  readonly npcReaction: string;
  readonly downside: string;
}

const uid = (n: number) => `a1000000-0000-4000-8000-${n.toString(16).padStart(12, "0")}`;

let nextId = 1;
const poolTrait = (
  name: string,
  type: TraitType,
  rollTags: readonly RollTag[],
  npcReaction: string,
  downside: string,
): PoolTrait => ({
  id: uid(nextId++),
  name,
  type,
  rollTags,
  modifier: type === "strength" ? 2 : -2,
  npcReaction,
  downside,
});

const STRENGTHS = {
  observant: poolTrait(
    "Observant",
    "strength",
    ["perception"],
    "People notice you watching and choose their words more carefully.",
    "You spot trouble early, which means you rarely get to feign surprise.",
  ),
  silverTongued: poolTrait(
    "Silver-Tongued",
    "strength",
    ["persuasion"],
    "Listeners lean in; even grudges soften a notch when you speak.",
    "Folks expect you to talk your way out of everything.",
  ),
  heavyHanded: poolTrait(
    "Heavy-Handed",
    "strength",
    ["force"],
    "Bullies reconsider when you crack your knuckles.",
    "Delicate work and quiet exits are never your first idea.",
  ),
  lightFingered: poolTrait(
    "Light-Fingered",
    "strength",
    ["stealth"],
    "Pockets seem to empty themselves when you pass by.",
    "If something goes missing, eyes find you first.",
  ),
  stubborn: poolTrait(
    "Stubborn",
    "strength",
    ["resilience"],
    "People stop arguing once they realize you will not bend.",
    "Compromise feels like defeat, even when it would save you.",
  ),
  curious: poolTrait(
    "Curious",
    "strength",
    ["knowledge", "perception"],
    "Others volunteer details you never asked for aloud.",
    "You tug on threads that were safer left alone.",
  ),
  restless: poolTrait(
    "Restless",
    "strength",
    ["stealth"],
    "You read maps and exits faster than most read faces.",
    "Staying put makes you itch, even when patience would win.",
  ),
};

const FLAWS = {
  overcommitted: poolTrait(
    "Overcommitted",
    "flaw",
    ["resilience"],
    "People trust you with more than you can carry.",
    "You say yes before counting the cost.",
  ),
  plainSpoken: poolTrait(
    "Plain-Spoken",
    "flaw",
    ["persuasion"],
    "Everyone knows where you stand, for better or worse.",
    "Tact is a foreign language when the truth is simpler.",
  ),
  reckless: poolTrait(
    "Reckless",
    "flaw",
    ["force"],
    "Allies follow your charge, then wonder why.",
    "You confuse bravery with forgetting the exit.",
  ),
  softHeart: poolTrait(
    "Soft-Hearted",
    "flaw",
    ["persuasion"],
    "Strangers confess troubles you did not invite.",
    "Hard choices hurt you longer than they should.",
  ),
  grudgeHolder: poolTrait(
    "Grudge-Holder",
    "flaw",
    ["resilience"],
    "Old slights stay vivid; forgiveness costs you pride.",
    "You reopen fights everyone else buried.",
  ),
  rumorMagnet: poolTrait(
    "Rumor-Magnet",
    "flaw",
    ["perception"],
    "Gossip finds you even when you hide.",
    "Stories attach to your name whether you earned them or not.",
  ),
};

/** Featured strengths per preset (from preset pack stubs) plus shared picks. */
const PRESET_POOL: Record<
  WorldPreset,
  { strengths: readonly PoolTrait[]; flaws: readonly PoolTrait[] }
> = {
  low_magic_frontier: {
    strengths: [
      poolTrait(
        "Trail-Hardened",
        "strength",
        ["resilience", "perception"],
        "Road folk assume you have already earned your miles.",
        "Civilized comfort feels flimsy after so much dust.",
      ),
      poolTrait(
        "Plain-Spoken",
        "strength",
        ["persuasion"],
        "Haggling ends faster when nobody performs for the crowd.",
        "You skip the poetry and sometimes the mercy in it.",
      ),
      STRENGTHS.observant,
      STRENGTHS.stubborn,
      STRENGTHS.heavyHanded,
    ],
    flaws: [
      FLAWS.softHeart,
      FLAWS.grudgeHolder,
      poolTrait(
        "Wary of Magic",
        "flaw",
        ["knowledge"],
        "You refuse charms that others swallow without thought.",
        "Useful wonders get lumped in with cruel ones.",
      ),
      FLAWS.reckless,
    ],
  },
  cyberpunk_noir: {
    strengths: [
      poolTrait(
        "Street-Smart",
        "strength",
        ["perception", "stealth"],
        "Fixers size you up as someone who already paid tuition.",
        "You trust alleys more than contracts.",
      ),
      poolTrait(
        "Wired",
        "strength",
        ["knowledge"],
        "Tech answers when you lean on the net.",
        "You reach for a port when flesh would be wiser.",
      ),
      STRENGTHS.lightFingered,
      STRENGTHS.silverTongued,
    ],
    flaws: [
      poolTrait(
        "Burned Bridges",
        "flaw",
        ["persuasion"],
        "Old contacts remember the favor you never returned.",
        "Doors that should open stay coded against you.",
      ),
      FLAWS.rumorMagnet,
      FLAWS.softHeart,
    ],
  },
  deep_space_drift: {
    strengths: [
      poolTrait(
        "Cool Under Pressure",
        "strength",
        ["resilience"],
        "The crew steadies when your voice stays level.",
        "You bottle fear until it comes out sideways.",
      ),
      poolTrait(
        "Tinkerer",
        "strength",
        ["knowledge"],
        "Jury-rigged fixes hold longer than they should.",
        "You pull systems apart when rest would do.",
      ),
      STRENGTHS.observant,
      STRENGTHS.stubborn,
    ],
    flaws: [
      poolTrait(
        "Claustrophobic",
        "flaw",
        ["resilience"],
        "Tight corridors make your hands shake.",
        "You pick fights to avoid small rooms.",
      ),
      FLAWS.overcommitted,
      FLAWS.rumorMagnet,
    ],
  },
  modern_slice_of_life: {
    strengths: [
      poolTrait(
        "Warm",
        "strength",
        ["persuasion"],
        "Neighbors leave soup on your step without being asked.",
        "You absorb everyone else's moods like a sponge.",
      ),
      poolTrait(
        "Overcommitted",
        "strength",
        ["resilience"],
        "Friends call you first because you always show up.",
        "You stretch yourself thin and call it loyalty.",
      ),
      STRENGTHS.curious,
      STRENGTHS.silverTongued,
    ],
    flaws: [
      FLAWS.overcommitted,
      FLAWS.softHeart,
      poolTrait(
        "People-Pleaser",
        "flaw",
        ["persuasion"],
        "You apologize for weather you did not cause.",
        "Your own needs wait at the bottom of the list.",
      ),
    ],
  },
  starlight_academy: {
    strengths: [
      poolTrait(
        "Stargazer",
        "strength",
        ["knowledge", "perception"],
        "Professors quote your late-night observatory notes.",
        "You miss footsteps while tracking constellations.",
      ),
      poolTrait(
        "Night-Owl Scholar",
        "strength",
        ["knowledge"],
        "Candlelit stacks feel like home.",
        "Dawn lectures find you hollow-eyed.",
      ),
      STRENGTHS.curious,
      STRENGTHS.silverTongued,
    ],
    flaws: [
      poolTrait(
        "Grade Anxious",
        "flaw",
        ["resilience"],
        "Tutors offer help before you ask.",
        "One bad mark replays for weeks.",
      ),
      FLAWS.rumorMagnet,
      FLAWS.softHeart,
    ],
  },
  rose_hall_university: {
    strengths: [
      poolTrait(
        "Soft-Spoken",
        "strength",
        ["persuasion"],
        "Company leans close to catch your words.",
        "Louder voices drown you in crowded rooms.",
      ),
      poolTrait(
        "Secret Romantic",
        "strength",
        ["persuasion", "perception"],
        "You notice the longing people try to hide.",
        "You invest in crushes before checking if they are real.",
      ),
      STRENGTHS.observant,
      STRENGTHS.curious,
    ],
    flaws: [
      poolTrait(
        "Proper to a Fault",
        "flaw",
        ["persuasion"],
        "Etiquette teachers cite you as an example.",
        "Honest heat feels indecent when manners demand a smile.",
      ),
      FLAWS.softHeart,
      FLAWS.grudgeHolder,
    ],
  },
  arcane_collegium: {
    strengths: [
      poolTrait(
        "Spell-Prone",
        "strength",
        ["knowledge", "force"],
        "Auras flicker when you are near; instructors watch closely.",
        "Cantrips slip out when you are only annoyed.",
      ),
      poolTrait(
        "Rule-Bender",
        "strength",
        ["knowledge"],
        "You find loopholes in syllabi other students miss.",
        "Faculty keeps a separate file with your name on it.",
      ),
      STRENGTHS.curious,
      STRENGTHS.lightFingered,
    ],
    flaws: [
      poolTrait(
        "Mana-Hungover",
        "flaw",
        ["resilience"],
        "Friends bring tea after your big casts.",
        "Powerful workings leave you shaky for days.",
      ),
      FLAWS.reckless,
      FLAWS.rumorMagnet,
    ],
  },
  fake_dating_semester: {
    strengths: [
      poolTrait(
        "Quick-Witted",
        "strength",
        ["persuasion"],
        "You cover slips with jokes that land.",
        "People think you are performing even when you are sincere.",
      ),
      poolTrait(
        "Guarded Heart",
        "strength",
        ["resilience"],
        "You spot liars because you practice daily.",
        "Real vulnerability feels like losing the game.",
      ),
      STRENGTHS.silverTongued,
      STRENGTHS.observant,
    ],
    flaws: [
      poolTrait(
        "Terrible Liar",
        "flaw",
        ["persuasion"],
        "Friends tease you before you finish the fib.",
        "White lies blush on your face.",
      ),
      FLAWS.softHeart,
      FLAWS.overcommitted,
    ],
  },
  shogun_academy: {
    strengths: [
      poolTrait(
        "Steadfast",
        "strength",
        ["resilience", "force"],
        "Training partners trust you to hold the line.",
        "You shoulder burdens meant for two.",
      ),
      poolTrait(
        "Restrained",
        "strength",
        ["perception"],
        "Instructors praise the stillness in your guard.",
        "Feelings stay locked behind ceremony.",
      ),
      STRENGTHS.stubborn,
      STRENGTHS.heavyHanded,
    ],
    flaws: [
      poolTrait(
        "Honor-Bound",
        "flaw",
        ["persuasion"],
        "Rivals exploit vows you will not break.",
        "Mercy can look like weakness here.",
      ),
      FLAWS.grudgeHolder,
      FLAWS.plainSpoken,
    ],
  },
  academy_of_houses: {
    strengths: [
      poolTrait(
        "House Loyal",
        "strength",
        ["persuasion", "force"],
        "Your dorm rallies when you raise a banner.",
        "Rival houses read you before you speak.",
      ),
      poolTrait(
        "Politically Savvy",
        "strength",
        ["perception", "persuasion"],
        "You hear alliance shifts in hallway whispers.",
        "Every kindness might be a maneuver.",
      ),
      STRENGTHS.silverTongued,
      STRENGTHS.observant,
    ],
    flaws: [
      poolTrait(
        "Faction Fodder",
        "flaw",
        ["resilience"],
        "Captains recruit you for errands that stain cuffs.",
        "House pride costs you friendships elsewhere.",
      ),
      FLAWS.rumorMagnet,
      FLAWS.grudgeHolder,
    ],
  },
  qa_anime_courtyard: {
    strengths: [
      poolTrait(
        "Accidentally Popular",
        "strength",
        ["persuasion"],
        "Invitations multiply no matter how ordinary you try to act.",
        "You cannot tell kindness from a setup.",
      ),
      poolTrait(
        "Quick Comeback",
        "strength",
        ["persuasion", "perception"],
        "Awkward moments shrink when you laugh first.",
        "Jokes land when you needed honesty.",
      ),
      STRENGTHS.observant,
      STRENGTHS.silverTongued,
    ],
    flaws: [
      poolTrait(
        "Soft Heart",
        "flaw",
        ["persuasion"],
        "You accept every errand and shared umbrella.",
        "Saying no feels cruel even when you should.",
      ),
      FLAWS.rumorMagnet,
      FLAWS.overcommitted,
    ],
  },
  custom: {
    strengths: [STRENGTHS.curious, STRENGTHS.restless, STRENGTHS.observant, STRENGTHS.stubborn],
    flaws: [FLAWS.overcommitted, FLAWS.reckless, FLAWS.softHeart, FLAWS.rumorMagnet],
  },
};

const byId = new Map<string, PoolTrait>();
for (const preset of Object.keys(PRESET_POOL) as WorldPreset[]) {
  for (const trait of [...PRESET_POOL[preset].strengths, ...PRESET_POOL[preset].flaws]) {
    byId.set(trait.id, trait);
    byId.set(trait.name.toLowerCase(), trait);
  }
}

export function traitsForPreset(preset: WorldPreset): {
  strengths: PoolTrait[];
  flaws: PoolTrait[];
} {
  const pool = PRESET_POOL[preset];
  return {
    strengths: [...pool.strengths],
    flaws: [...pool.flaws],
  };
}

export function poolTraitById(id: string): PoolTrait | undefined {
  return byId.get(id);
}

export function poolTraitByName(name: string): PoolTrait | undefined {
  return byId.get(name.toLowerCase());
}

export const CHARACTER_PLACEHOLDERS: Record<
  WorldPreset,
  { bio: string; goal: string; fear: string }
> = {
  low_magic_frontier: {
    bio: "A retired bell-founder with one last commission up the road.",
    goal: "Finish the job and finally go home.",
    fear: "That the hollow ring in the new bell is a warning.",
  },
  cyberpunk_noir: {
    bio: "A fixer between gigs, still wearing yesterday's rain.",
    goal: "Pay off the debt that has your real name on it.",
    fear: "Waking up exported to a server you cannot unplug.",
  },
  deep_space_drift: {
    bio: "Third-shift engineer on a hauler two payments from scrap.",
    goal: "Reach the next port with air to spare.",
    fear: "The long quiet between the bulkheads.",
  },
  modern_slice_of_life: {
    bio: "New in the building, old in the habit of checking locks twice.",
    goal: "Belong somewhere without performing it.",
    fear: "Becoming background in someone else's story.",
  },
  starlight_academy: {
    bio: "Scholarship student who sleeps in the observatory more than the dorm.",
    goal: "Earn a recommendation that opens every door.",
    fear: "Failing publicly in front of the whole hill.",
  },
  rose_hall_university: {
    bio: "Transfer student learning which smiles are sincere.",
    goal: "Find one honest friend before finals.",
    fear: "Being laughed at once word gets out.",
  },
  arcane_collegium: {
    bio: "Probationary student with ink-stained cuffs and a borrowed wand.",
    goal: "Master one spell well enough to teach it.",
    fear: "A miscast that cannot be unsaid.",
  },
  fake_dating_semester: {
    bio: "You agreed to one semester of pretending for reasons you will not say yet.",
    goal: "Keep the act believable until it pays off.",
    fear: "Catching real feelings for the performance.",
  },
  shogun_academy: {
    bio: "A late arrival still learning which bow depth means respect.",
    goal: "Win a place on the autumn roster.",
    fear: "Dishonor that follows your family name home.",
  },
  academy_of_houses: {
    bio: "Sorted young, still deciding how much loyalty costs.",
    goal: "Lead your house without losing yourself.",
    fear: "Being used as a pawn in a dance you did not choose.",
  },
  qa_anime_courtyard: {
    bio: "Transfer student still learning everyone's nicknames and grudges.",
    goal: "Survive the term without breaking anyone's heart on accident.",
    fear: "The whole courtyard watching when you choose wrong.",
  },
  custom: {
    bio: "Someone with a past they mention only when pressed.",
    goal: "See what this story becomes.",
    fear: "That the answer is already written.",
  },
};

export const OFFER_COUNTS = { strength: 5, flaw: 4 } as const;
