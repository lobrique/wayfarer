CREATE TABLE "character_traits" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"character_id" uuid NOT NULL,
	"trait_id" uuid,
	"name" text NOT NULL,
	"type" text NOT NULL,
	"roll_tags" text[] DEFAULT '{}' NOT NULL,
	"modifier" smallint NOT NULL,
	"npc_reaction" text DEFAULT '' NOT NULL,
	"downside" text DEFAULT '' NOT NULL,
	"is_custom" boolean DEFAULT false NOT NULL,
	CONSTRAINT "character_traits_type_check" CHECK ("character_traits"."type" in ('strength', 'flaw'))
);
--> statement-breakpoint
ALTER TABLE "players" RENAME TO "characters";--> statement-breakpoint
ALTER TABLE "characters" DROP CONSTRAINT "players_world_id_unique";--> statement-breakpoint
ALTER TABLE "characters" DROP CONSTRAINT "players_world_id_worlds_id_fk";
--> statement-breakpoint
ALTER TABLE "characters" ADD COLUMN "pronouns" text DEFAULT 'they/them' NOT NULL;--> statement-breakpoint
ALTER TABLE "characters" ADD COLUMN "goal" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "characters" ADD COLUMN "fear" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "characters" ADD COLUMN "fortune_points" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "character_traits" ADD CONSTRAINT "character_traits_character_id_characters_id_fk" FOREIGN KEY ("character_id") REFERENCES "public"."characters"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "characters" ADD CONSTRAINT "characters_world_id_worlds_id_fk" FOREIGN KEY ("world_id") REFERENCES "public"."worlds"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
INSERT INTO "character_traits" ("character_id", "trait_id", "name", "type", "roll_tags", "modifier", "npc_reaction", "downside", "is_custom")
SELECT c.id, NULL, trait.value, 'strength', ARRAY[]::text[], 2, '', '', false
FROM "characters" c
CROSS JOIN LATERAL jsonb_array_elements_text(c.traits) AS trait(value);--> statement-breakpoint
ALTER TABLE "characters" DROP COLUMN "traits";--> statement-breakpoint
ALTER TABLE "characters" ADD CONSTRAINT "characters_world_id_unique" UNIQUE("world_id");--> statement-breakpoint
ALTER TABLE "characters" ADD CONSTRAINT "characters_fortune_points_check" CHECK ("characters"."fortune_points" >= 0);