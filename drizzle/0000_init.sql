CREATE TABLE "factions_reputation" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"world_id" uuid NOT NULL,
	"name" text NOT NULL,
	"score" smallint DEFAULT 0 NOT NULL,
	"standing_label" text NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	CONSTRAINT "factions_reputation_score_check" CHECK ("factions_reputation"."score" between -10 and 10)
);
--> statement-breakpoint
CREATE TABLE "inventory_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"world_id" uuid NOT NULL,
	"name" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"quantity" integer DEFAULT 1 NOT NULL,
	"is_key_item" boolean DEFAULT false NOT NULL,
	CONSTRAINT "inventory_items_quantity_check" CHECK ("inventory_items"."quantity" > 0)
);
--> statement-breakpoint
CREATE TABLE "npcs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"world_id" uuid NOT NULL,
	"name" text NOT NULL,
	"role" text NOT NULL,
	"relationship_score" smallint DEFAULT 0 NOT NULL,
	"relationship_label" text NOT NULL,
	"last_interaction" text,
	"known_facts" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	CONSTRAINT "npcs_relationship_score_check" CHECK ("npcs"."relationship_score" between -10 and 10)
);
--> statement-breakpoint
CREATE TABLE "players" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"world_id" uuid NOT NULL,
	"name" text NOT NULL,
	"bio" text DEFAULT '' NOT NULL,
	"traits" jsonb NOT NULL,
	"current_status" text DEFAULT '' NOT NULL,
	CONSTRAINT "players_world_id_unique" UNIQUE("world_id")
);
--> statement-breakpoint
CREATE TABLE "scenes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"world_id" uuid NOT NULL,
	"turn_number" integer NOT NULL,
	"request_id" uuid NOT NULL,
	"user_action" text,
	"rng_result" jsonb,
	"narrative_text" text NOT NULL,
	"choices" jsonb NOT NULL,
	"state_diff" jsonb NOT NULL,
	"state_before" jsonb,
	"model_used" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "scenes_world_turn_unique" UNIQUE("world_id","turn_number"),
	CONSTRAINT "scenes_request_id_unique" UNIQUE("request_id"),
	CONSTRAINT "scenes_turn_number_check" CHECK ("scenes"."turn_number" >= 0),
	CONSTRAINT "scenes_user_action_check" CHECK (("scenes"."turn_number" = 0) = ("scenes"."user_action" is null)),
	CONSTRAINT "scenes_state_before_check" CHECK (("scenes"."turn_number" = 0) = ("scenes"."state_before" is null))
);
--> statement-breakpoint
CREATE TABLE "unlock_attempts" (
	"key" text PRIMARY KEY NOT NULL,
	"count" integer NOT NULL,
	"window_started_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "worlds" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" text NOT NULL,
	"preset" text NOT NULL,
	"genre" text NOT NULL,
	"tone" text NOT NULL,
	"structure" text NOT NULL,
	"consequences" text NOT NULL,
	"pacing" text NOT NULL,
	"rng_frequency" text NOT NULL,
	"model_usage_tier" smallint NOT NULL,
	"world_bible" jsonb NOT NULL,
	"current_location" text NOT NULL,
	"current_time_label" text NOT NULL,
	"rolling_summary" text DEFAULT '' NOT NULL,
	"turn_count" integer DEFAULT 0 NOT NULL,
	"ended_at" timestamp with time zone,
	"ended_reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "worlds_preset_check" CHECK ("worlds"."preset" in ('low_magic_frontier', 'cyberpunk_noir', 'deep_space_drift', 'modern_slice_of_life', 'custom')),
	CONSTRAINT "worlds_structure_check" CHECK ("worlds"."structure" in ('open_sandbox', 'sandbox_with_plot', 'focused_questline')),
	CONSTRAINT "worlds_consequences_check" CHECK ("worlds"."consequences" in ('forgiving', 'realistic', 'hardcore')),
	CONSTRAINT "worlds_pacing_check" CHECK ("worlds"."pacing" in ('snappy', 'novel')),
	CONSTRAINT "worlds_rng_frequency_check" CHECK ("worlds"."rng_frequency" in ('off', 'key_moments', 'frequent')),
	CONSTRAINT "worlds_model_usage_tier_check" CHECK ("worlds"."model_usage_tier" between 1 and 3),
	CONSTRAINT "worlds_turn_count_check" CHECK ("worlds"."turn_count" >= 0),
	CONSTRAINT "worlds_ended_check" CHECK (("worlds"."ended_at" is null) = ("worlds"."ended_reason" is null))
);
--> statement-breakpoint
ALTER TABLE "factions_reputation" ADD CONSTRAINT "factions_reputation_world_id_worlds_id_fk" FOREIGN KEY ("world_id") REFERENCES "public"."worlds"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "inventory_items" ADD CONSTRAINT "inventory_items_world_id_worlds_id_fk" FOREIGN KEY ("world_id") REFERENCES "public"."worlds"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "npcs" ADD CONSTRAINT "npcs_world_id_worlds_id_fk" FOREIGN KEY ("world_id") REFERENCES "public"."worlds"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "players" ADD CONSTRAINT "players_world_id_worlds_id_fk" FOREIGN KEY ("world_id") REFERENCES "public"."worlds"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "scenes" ADD CONSTRAINT "scenes_world_id_worlds_id_fk" FOREIGN KEY ("world_id") REFERENCES "public"."worlds"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "factions_reputation_world_name_unique" ON "factions_reputation" USING btree ("world_id",lower("name"));--> statement-breakpoint
CREATE UNIQUE INDEX "inventory_items_world_name_unique" ON "inventory_items" USING btree ("world_id",lower("name"));--> statement-breakpoint
CREATE UNIQUE INDEX "npcs_world_name_unique" ON "npcs" USING btree ("world_id",lower("name"));--> statement-breakpoint
CREATE INDEX "worlds_updated_at_idx" ON "worlds" USING btree ("updated_at" DESC NULLS LAST);