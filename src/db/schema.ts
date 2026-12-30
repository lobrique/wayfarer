import { relations, sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgTable,
  smallint,
  text,
  timestamp,
  unique,
  uniqueIndex,
  uuid,
  type AnyPgColumn,
} from "drizzle-orm/pg-core";
// Relative imports: drizzle-kit loads this file without the "@/" alias. The server
// contracts must stay type-only here because drizzle-kit cannot load "server-only".
import {
  npcRomancePairingSchema,
  playerRomancePairingSchema,
  type NpcRomancePairing,
  type PlayerRomancePairing,
} from "../contracts/romance-pairing";
import {
  consequencesSchema,
  heatLevelSchema,
  loveInterestModeSchema,
  mechanicsModeSchema,
  storyModeSchema,
  modelUsageStopSchema,
  romancePacingSchema,
  readingLevelSchema,
  rngFrequencySchema,
  structureSchema,
  turnLengthSchema,
  worldPresetSchema,
  type Consequences,
  type ReadingLevel,
  type HeatLevel,
  type LoveInterestMode,
  type MechanicsMode,
  type StoryMode,
  type ModelUsageStop,
  type RomancePacing,
  type RngFrequency,
  type Structure,
  type TurnLength,
  type WorldPreset,
} from "../contracts/settings";
import {
  twistRevealEarnSchema,
  twistRevealModeSchema,
  type TwistRevealEarn,
  type TwistRevealMode,
} from "../contracts/twist-reveal";
import type { InventoryUseEffect } from "../contracts/entities";
import type { IllustrationBrief, IllustrationJobStatus } from "../contracts/illustration";
import type { Choice, RollResult } from "../contracts/scene";
import type { KnownFact, StateDiff, WorldBible, WorldSnapshot } from "../contracts/server";

// Enumerations are text plus a CHECK constraint, which is simpler to change in a
// later migration than a Postgres enum type.
const oneOf = (column: AnyPgColumn, values: readonly string[]) =>
  sql`${column} in (${sql.raw(values.map((value) => `'${value}'`).join(", "))})`;

const scoreInRange = (column: AnyPgColumn) => sql`${column} between -10 and 10`;

export type RecapCache = {
  text: string;
  turnCount: number;
};

const worldId = () =>
  uuid("world_id")
    .notNull()
    .references(() => worlds.id, { onDelete: "cascade" });

export const worlds = pgTable(
  "worlds",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** Whose library this world is in. The passcode gate sets it; clients never choose it. */
    userId: text("user_id").notNull().default("primary"),
    title: text("title").notNull(),
    preset: text("preset").$type<WorldPreset>().notNull(),
    genre: text("genre").notNull(),
    tone: text("tone").notNull(),
    toneCustom: text("tone_custom"),
    readingLevel: text("reading_level").$type<ReadingLevel>().notNull().default("straightforward"),
    structure: text("structure").$type<Structure>().notNull(),
    consequences: text("consequences").$type<Consequences>().notNull(),
    turnLength: text("turn_length").$type<TurnLength>().notNull(),
    turnLengthAdaptive: boolean("turn_length_adaptive").notNull().default(false),
    rngFrequency: text("rng_frequency").$type<RngFrequency>().notNull(),
    tapToRoll: boolean("tap_to_roll").notNull().default(false),
    modelUsageStop: text("model_usage_stop").$type<ModelUsageStop>().notNull(),
    undoUsedThisTurn: boolean("undo_used_this_turn").notNull().default(false),
    mechanicsMode: text("mechanics_mode").$type<MechanicsMode>().notNull().default("full_rpg"),
    storyMode: text("story_mode").$type<StoryMode>().notNull().default("both"),
    heatLevel: text("heat_level").$type<HeatLevel>().notNull().default("fade_to_black"),
    romancePacing: text("romance_pacing").$type<RomancePacing>().notNull().default("steady"),
    loveInterestMode: text("love_interest_mode")
      .$type<LoveInterestMode>()
      .notNull()
      .default("single"),
    playerRomancePairing: text("player_romance_pairing")
      .$type<PlayerRomancePairing>()
      .notNull()
      .default("man_with_woman_only"),
    npcRomancePairing: text("npc_romance_pairing")
      .$type<NpcRomancePairing>()
      .notNull()
      .default("woman_woman_and_man_woman_only"),
    twistRevealMode: text("twist_reveal_mode").$type<TwistRevealMode>().notNull().default("sealed"),
    twistRevealEarn: text("twist_reveal_earn")
      .$type<TwistRevealEarn>()
      .notNull()
      .default("discovery_first"),
    twistRevealNote: text("twist_reveal_note").notNull().default(""),
    magicTechLevel: smallint("magic_tech_level").notNull().default(50),
    centralConflict: text("central_conflict").notNull().default(""),
    /** Holds the hidden plot. Never select it for a client-facing response. */
    worldBible: jsonb("world_bible").$type<WorldBible>().notNull(),
    currentLocation: text("current_location").notNull(),
    currentTimeLabel: text("current_time_label").notNull(),
    rollingSummary: text("rolling_summary").notNull().default(""),
    /** Equals the latest scene's turn_number. */
    turnCount: integer("turn_count").notNull().default(0),
    /** Both null while the story is still going. */
    endedAt: timestamp("ended_at", { withTimezone: true }),
    endedReason: text("ended_reason"),
    /** Seeded title shuffle; stable after create. */
    titleSeed: integer("title_seed").notNull(),
    /** Seeded banner art; stable after create. */
    bannerSeed: integer("banner_seed").notNull(),
    /** Last time the player took a turn (or created the world). */
    lastPlayedAt: timestamp("last_played_at", { withTimezone: true }).notNull(),
    /** Last time the player opened the play screen. Drives the stale reopen recap. */
    lastOpenedAt: timestamp("last_opened_at", { withTimezone: true }),
    /** Cached short recap for stale reopens at `turn_count` when it was written. */
    recapCache: jsonb("recap_cache").$type<RecapCache | null>(),
    /** One-line hook for the library card. */
    lastTeaser: text("last_teaser").notNull().default(""),
    /** When true (or env flag), beat illustration jobs enqueue after create. */
    illustrationsEnabled: boolean("illustrations_enabled").notNull().default(false),
    /** When set, hidden from the library until purged. */
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    index("worlds_updated_at_idx").on(t.updatedAt.desc()),
    index("worlds_last_played_at_idx").on(t.lastPlayedAt.desc()),
    index("worlds_user_id_idx").on(t.userId),
    uniqueIndex("worlds_user_title_active_unique")
      .on(t.userId, sql`lower(${t.title})`)
      .where(sql`${t.deletedAt} is null`),
    check("worlds_reading_level_check", oneOf(t.readingLevel, readingLevelSchema.options)),
    check("worlds_preset_check", oneOf(t.preset, worldPresetSchema.options)),
    check("worlds_mechanics_mode_check", oneOf(t.mechanicsMode, mechanicsModeSchema.options)),
    check("worlds_story_mode_check", oneOf(t.storyMode, storyModeSchema.options)),
    check("worlds_heat_level_check", oneOf(t.heatLevel, heatLevelSchema.options)),
    check("worlds_romance_pacing_check", oneOf(t.romancePacing, romancePacingSchema.options)),
    check(
      "worlds_love_interest_mode_check",
      oneOf(t.loveInterestMode, loveInterestModeSchema.options),
    ),
    check(
      "worlds_player_romance_pairing_check",
      oneOf(t.playerRomancePairing, playerRomancePairingSchema.options),
    ),
    check(
      "worlds_npc_romance_pairing_check",
      oneOf(t.npcRomancePairing, npcRomancePairingSchema.options),
    ),
    check(
      "worlds_twist_reveal_mode_check",
      oneOf(t.twistRevealMode, twistRevealModeSchema.options),
    ),
    check(
      "worlds_twist_reveal_earn_check",
      oneOf(t.twistRevealEarn, twistRevealEarnSchema.options),
    ),
    check("worlds_structure_check", oneOf(t.structure, structureSchema.options)),
    check("worlds_consequences_check", oneOf(t.consequences, consequencesSchema.options)),
    check("worlds_turn_length_check", oneOf(t.turnLength, turnLengthSchema.options)),
    check("worlds_rng_frequency_check", oneOf(t.rngFrequency, rngFrequencySchema.options)),
    check("worlds_model_usage_stop_check", oneOf(t.modelUsageStop, modelUsageStopSchema.options)),
    check("worlds_magic_tech_level_check", sql`${t.magicTechLevel} between 0 and 100`),
    check("worlds_turn_count_check", sql`${t.turnCount} >= 0`),
    check("worlds_ended_check", sql`(${t.endedAt} is null) = (${t.endedReason} is null)`),
  ],
);

export type CharacterTraitType = "strength" | "flaw";

export const characters = pgTable(
  "characters",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    worldId: worldId(),
    name: text("name").notNull(),
    bio: text("bio").notNull().default(""),
    /** Preset value such as "he/him", or a custom pronoun string. */
    pronouns: text("pronouns").notNull().default("he/him"),
    goal: text("goal").notNull().default(""),
    fear: text("fear").notNull().default(""),
    fortunePoints: integer("fortune_points").notNull().default(0),
    coinBalance: integer("coin_balance").notNull().default(0),
    currentStatus: text("current_status").notNull().default(""),
  },
  (t) => [
    unique("characters_world_id_unique").on(t.worldId),
    check("characters_fortune_points_check", sql`${t.fortunePoints} >= 0`),
    check("characters_coin_balance_check", sql`${t.coinBalance} >= 0`),
  ],
);

export const characterTraits = pgTable(
  "character_traits",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    characterId: uuid("character_id")
      .notNull()
      .references(() => characters.id, { onDelete: "cascade" }),
    /** Preset pool id when the trait came from a pack. Null for legacy backfill rows. */
    traitId: uuid("trait_id"),
    name: text("name").notNull(),
    type: text("type").$type<CharacterTraitType>().notNull(),
    rollTags: text("roll_tags").array().notNull().default([]),
    modifier: smallint("modifier").notNull(),
    npcReaction: text("npc_reaction").notNull().default(""),
    downside: text("downside").notNull().default(""),
    isCustom: boolean("is_custom").notNull().default(false),
  },
  (t) => [check("character_traits_type_check", oneOf(t.type, ["strength", "flaw"] as const))],
);

export const npcs = pgTable(
  "npcs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    worldId: worldId(),
    name: text("name").notNull(),
    role: text("role").notNull(),
    relationshipScore: smallint("relationship_score").notNull().default(0),
    relationshipLabel: text("relationship_label").notNull(),
    lastInteraction: text("last_interaction"),
    /** Entries marked isSecret never reach the client. */
    knownFacts: jsonb("known_facts").$type<KnownFact[]>().notNull().default([]),
    isActive: boolean("is_active").notNull().default(true),
    /** Stable personality, shown to the player. Null until something records it. */
    coreTraits: text("core_traits"),
    /** How the character looks, for a later picture. Not a secret. */
    appearancePrompt: text("appearance_prompt"),
    referenceImageUrl: text("reference_image_url"),
    /** Stable story tint; unique among love-interest NPCs in this world. */
    colorIndex: smallint("color_index").notNull().default(0),
    /** Short player-facing blurb for the NPC detail sheet. */
    whoSummary: text("who_summary"),
    /** Whether this NPC is in the current scene; reset each turn on the server. */
    inScene: boolean("in_scene").notNull().default(false),
    /** Primary romantic arc NPC (love-interest rules); gets a dedicated palette slot. */
    isLoveInterest: boolean("is_love_interest").notNull().default(false),
    /** Romantic warmth toward the player; -10 to +10. */
    affectionScore: smallint("affection_score").notNull().default(0),
    /** Possessive or rivalrous tension; -10 to +10. */
    jealousyScore: smallint("jealousy_score").notNull().default(0),
    /** Optional tie to a faction row for standing on the People card. */
    factionName: text("faction_name"),
  },
  (t) => [
    uniqueIndex("npcs_world_name_unique").on(t.worldId, sql`lower(${t.name})`),
    check("npcs_relationship_score_check", scoreInRange(t.relationshipScore)),
    check("npcs_affection_score_check", scoreInRange(t.affectionScore)),
    check("npcs_jealousy_score_check", scoreInRange(t.jealousyScore)),
    check("npcs_color_index_check", sql`${t.colorIndex} >= 0 and ${t.colorIndex} < 8`),
  ],
);

export const inventoryItems = pgTable(
  "inventory_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    worldId: worldId(),
    name: text("name").notNull(),
    description: text("description").notNull().default(""),
    quantity: integer("quantity").notNull().default(1),
    isKeyItem: boolean("is_key_item").notNull().default(false),
    isUsable: boolean("is_usable").notNull().default(false),
    useEffect: text("use_effect").$type<InventoryUseEffect | null>(),
  },
  (t) => [
    uniqueIndex("inventory_items_world_name_unique").on(t.worldId, sql`lower(${t.name})`),
    check("inventory_items_quantity_check", sql`${t.quantity} > 0`),
    check(
      "inventory_items_use_effect_check",
      sql`(${t.isUsable} = false and ${t.useEffect} is null) or (${t.isUsable} = true and ${t.useEffect} is not null)`,
    ),
  ],
);

export const factionsReputation = pgTable(
  "factions_reputation",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    worldId: worldId(),
    name: text("name").notNull(),
    score: smallint("score").notNull().default(0),
    standingLabel: text("standing_label").notNull(),
    /** Shown to the player. */
    notes: text("notes").notNull().default(""),
  },
  (t) => [
    uniqueIndex("factions_reputation_world_name_unique").on(t.worldId, sql`lower(${t.name})`),
    check("factions_reputation_score_check", scoreInRange(t.score)),
  ],
);

export const illustrationJobs = pgTable(
  "illustration_jobs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    worldId: worldId(),
    beatId: text("beat_id").notNull(),
    briefHash: text("brief_hash").notNull(),
    /** Stored at enqueue so the GPU worker can build prompts without re-reading world rows. */
    brief: jsonb("brief").$type<IllustrationBrief>(),
    status: text("status").$type<IllustrationJobStatus>().notNull().default("pending"),
    assetUrl: text("asset_url"),
    error: text("error"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    unique("illustration_jobs_world_beat_unique").on(t.worldId, t.beatId),
    uniqueIndex("illustration_jobs_world_brief_hash_unique").on(t.worldId, t.briefHash),
    index("illustration_jobs_world_id_idx").on(t.worldId),
    check(
      "illustration_jobs_status_check",
      oneOf(t.status, ["pending", "running", "ready", "failed"] as const),
    ),
  ],
);

export const scenes = pgTable(
  "scenes",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    worldId: worldId(),
    /** 0 is the opening scene. */
    turnNumber: integer("turn_number").notNull(),
    /** The turn request's id, or the create-world request's id for the opening scene. */
    requestId: uuid("request_id").notNull(),
    userAction: text("user_action"),
    rngResult: jsonb("rng_result").$type<RollResult>(),
    narrativeText: text("narrative_text").notNull(),
    /** Null until a picture is stored for this scene. */
    imageUrl: text("image_url"),
    visualPrompt: text("visual_prompt"),
    choices: jsonb("choices").$type<Choice[]>().notNull(),
    stateDiff: jsonb("state_diff").$type<StateDiff>().notNull(),
    /** State before this turn, for undo. Null only for the opening scene. */
    stateBefore: jsonb("state_before").$type<WorldSnapshot>(),
    modelUsed: text("model_used").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    unique("scenes_world_turn_unique").on(t.worldId, t.turnNumber),
    unique("scenes_request_id_unique").on(t.requestId),
    check("scenes_turn_number_check", sql`${t.turnNumber} >= 0`),
    check("scenes_user_action_check", sql`(${t.turnNumber} = 0) = (${t.userAction} is null)`),
    check("scenes_state_before_check", sql`(${t.turnNumber} = 0) = (${t.stateBefore} is null)`),
  ],
);

/** Monthly Model Usage budget draw for the signed-in user (one row per account). */
export const userModelUsage = pgTable("user_model_usage", {
  userId: text("user_id").primaryKey(),
  /** Calendar month key, `YYYY-MM`, in America/Indianapolis. */
  periodMonth: text("period_month").notNull(),
  unitsUsed: integer("units_used").notNull().default(0),
});

/** Failed passcode guesses, counted per hashed client address and once for everyone. */
export const unlockAttempts = pgTable("unlock_attempts", {
  key: text("key").primaryKey(),
  count: integer("count").notNull(),
  windowStartedAt: timestamp("window_started_at", { withTimezone: true }).notNull(),
});

export const worldsRelations = relations(worlds, ({ one, many }) => ({
  character: one(characters),
  npcs: many(npcs),
  inventory: many(inventoryItems),
  factions: many(factionsReputation),
  scenes: many(scenes),
  illustrationJobs: many(illustrationJobs),
}));

export const illustrationJobsRelations = relations(illustrationJobs, ({ one }) => ({
  world: one(worlds, { fields: [illustrationJobs.worldId], references: [worlds.id] }),
}));

export const charactersRelations = relations(characters, ({ one, many }) => ({
  world: one(worlds, { fields: [characters.worldId], references: [worlds.id] }),
  traits: many(characterTraits),
}));

export const characterTraitsRelations = relations(characterTraits, ({ one }) => ({
  character: one(characters, {
    fields: [characterTraits.characterId],
    references: [characters.id],
  }),
}));
export const npcsRelations = relations(npcs, ({ one }) => ({
  world: one(worlds, { fields: [npcs.worldId], references: [worlds.id] }),
}));
export const inventoryItemsRelations = relations(inventoryItems, ({ one }) => ({
  world: one(worlds, { fields: [inventoryItems.worldId], references: [worlds.id] }),
}));
export const factionsReputationRelations = relations(factionsReputation, ({ one }) => ({
  world: one(worlds, { fields: [factionsReputation.worldId], references: [worlds.id] }),
}));
export const scenesRelations = relations(scenes, ({ one }) => ({
  world: one(worlds, { fields: [scenes.worldId], references: [worlds.id] }),
}));

export type WorldRow = typeof worlds.$inferSelect;
export type CharacterRow = typeof characters.$inferSelect;
export type CharacterTraitRow = typeof characterTraits.$inferSelect;
export type NpcRow = typeof npcs.$inferSelect;
export type InventoryItemRow = typeof inventoryItems.$inferSelect;
export type FactionRow = typeof factionsReputation.$inferSelect;
export type SceneRow = typeof scenes.$inferSelect;
export type IllustrationJobRow = typeof illustrationJobs.$inferSelect;
