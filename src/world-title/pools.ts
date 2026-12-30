import type { WorldPreset } from "@/contracts";

export interface TitlePool {
  patterns: readonly string[];
  banks: Record<string, readonly string[]>;
}

/** Preset-flavored word lists. Patterns use `{slot}` keys into `banks`. */
export const TITLE_POOLS: Record<WorldPreset, TitlePool> = {
  low_magic_frontier: {
    patterns: ["The {edge} {road}", "{name} at {place}", "Salt and {sign}"],
    banks: {
      edge: ["Broken", "Last", "Low", "Dust", "Red", "Quiet", "Iron"],
      road: ["Road", "Ford", "Pass", "Line", "Bridge", "Trail"],
      name: ["Harrow", "Pell", "Birch", "Slate", "Morrow", "Oske"],
      place: ["the Ford", "Harrow's Rest", "the Tollhouse", "Nightfall"],
      sign: ["Iron", "Ash", "Thorn", "Smoke", "Frost", "Copper"],
    },
  },
  cyberpunk_noir: {
    patterns: ["{color} {rain}", "Case of the {clue}", "{district} {hour}"],
    banks: {
      color: ["Neon", "Chrome", "Wet", "Static", "Black", "Cold"],
      rain: ["Rain", "Glass", "Debt", "Static", "Mirrors", "Smoke"],
      clue: ["Missing Chip", "Dead Courier", "False Name", "Burned Ledger"],
      district: ["Dockside", "Midlevel", "Underpass", "Gridlock"],
      hour: ["after Midnight", "at Closing", "before Dawn"],
    },
  },
  deep_space_drift: {
    patterns: ["{drift} {vessel}", "The {signal} {lane}", "{count} {units} Out"],
    banks: {
      drift: ["Long", "Hollow", "Slow", "Dark", "Thin", "Cold"],
      vessel: ["Wake", "Orbit", "Silence", "Transit", "Drift"],
      signal: ["Lost", "Faint", "Old", "False", "Distant"],
      lane: ["Lane", "Beacon", "Relay", "Sector"],
      count: ["Three", "Five", "Seven", "Ten"],
      units: ["Hours", "Cycles", "Burns", "Days"],
    },
  },
  modern_slice_of_life: {
    patterns: ["{small} {season}", "Letters from {place}", "{time} on {street}"],
    banks: {
      small: ["Late", "Quiet", "Second", "Borrowed", "Open", "Warm"],
      season: ["Rent", "Summer", "Tuesdays", "Neighbors", "Keys"],
      place: ["Apt 4B", "the Laundromat", "Maple Street", "the Corner Store"],
      time: ["Morning", "Evening", "Sunday", "Closing Time"],
      street: ["Maple", "Riverside", "the Block", "Home"],
    },
  },
  starlight_academy: {
    patterns: ["{sky} {term}", "Midnight {hall}", "The {secret} {society}"],
    banks: {
      sky: ["Starlight", "Hilltop", "Winter", "Lantern", "Comet", "Eclipse"],
      term: ["Semester", "Exam Week", "Society", "Dorm Row", "Year"],
      hall: ["Study Hall", "Observatory", "Courtyard", "Bell Tower"],
      secret: ["Hidden", "Fourth", "Moonlit", "Quiet", "Old"],
      society: ["Society", "Club", "Circle", "Tradition"],
    },
  },
  rose_hall_university: {
    patterns: ["{rose} {season}", "Tea at {hall}", "The {grace} {door}"],
    banks: {
      rose: ["Rose", "Ivy", "Autumn", "Gilded", "Quiet", "Polite"],
      season: ["Semester", "Garden Party", "Office Hours", "Ball"],
      hall: ["Rose Hall", "the Quad", "Faculty Row", "the Library"],
      grace: ["Gilded", "Side", "Garden", "Oak", "South"],
      door: ["Door", "Gate", "Walk", "Terrace"],
    },
  },
  arcane_collegium: {
    patterns: ["The {spell} {exam}", "{tower} {circle}", "Notes on the {rite}"],
    banks: {
      spell: ["Fifth", "Forbidden", "Practical", "Midnight", "Broken"],
      exam: ["Exam", "Practicum", "Thesis", "Ritual", "Trial"],
      tower: ["North", "Obsidian", "Chime", "Singing", "Hollow"],
      circle: ["Circle", "Court", "Seminar", "Society"],
      rite: ["Binding", "Echo", "Threshold", "Echo Rite"],
    },
  },
  fake_dating_semester: {
    patterns: ["{pretend} {term}", "For the {sake}", "Just Until {deadline}"],
    banks: {
      pretend: ["Borrowed", "Practice", "Public", "Staged", "Soft"],
      term: ["Semester", "Weekend", "Prom", "Parents' Visit"],
      sake: ["Cameras", "Family Dinner", "the Rumor", "the Stunt"],
      deadline: ["May", "Break", "Prom", "Graduation", "Winter"],
    },
  },
  shogun_academy: {
    patterns: ["{honor} {courtyard}", "The {blade} {lesson}", "{season} {duel}"],
    banks: {
      honor: ["Quiet", "Fifth", "Autumn", "Still", "Iron"],
      courtyard: ["Courtyard", "Line", "Court", "Gate"],
      blade: ["First", "Borrowed", "Hidden", "Rain"],
      lesson: ["Lesson", "Form", "Oath", "Discipline"],
      season: ["Spring", "Winter", "Rain", "Final"],
      duel: ["Duel", "Tournament", "Ranking", "Trial"],
    },
  },
  academy_of_houses: {
    patterns: ["{house} {night}", "The {banner} {games}", "Dance of the {crest}"],
    banks: {
      house: ["Rival", "Shared", "Midwinter", "Lantern", "Storm"],
      night: ["Night", "Feast", "Ball", "Tournament"],
      banner: ["Falling", "Raised", "Torn", "Shared"],
      games: ["Games", "Cup", "Week", "Trials"],
      crest: ["Houses", "Four Halls", "Founders", "Dorms"],
    },
  },
  qa_anime_courtyard: {
    patterns: ["{courtyard} {festival}", "The {bench} {rivalry}", "{lunch} {chaos}"],
    banks: {
      courtyard: ["Sunny", "Cherry", "East", "Clockwork", "Late"],
      festival: ["Festival", "Week", "Bench", "Bell"],
      bench: ["Shared", "Crowded", "Lucky", "Rival"],
      rivalry: ["Rivalry", "Truce", "Schedule", "Mix-Up"],
      lunch: ["Lunch", "Club", "Hallway", "Roof"],
      chaos: ["Chaos", "Audition", "Election", "Picnic"],
    },
  },
  custom: {
    patterns: ["The {tone} {thing}", "{place} of {sign}", "{name} and the {mystery}"],
    banks: {
      tone: ["Hidden", "Quiet", "Last", "Borrowed", "Strange", "Open"],
      thing: ["Hour", "Door", "Story", "Promise", "Road"],
      place: ["House", "City", "Garden", "Harbor", "Station"],
      sign: ["Leaves", "Stars", "Ash", "Glass", "Rain"],
      name: ["Mara", "Ellis", "Jordan", "Sable", "Rowan"],
      mystery: ["Letter", "Key", "Guest", "Signal", "Silence"],
    },
  },
};
