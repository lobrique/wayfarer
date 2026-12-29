ALTER TABLE "npcs" ADD COLUMN "affection_score" smallint DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "npcs" ADD COLUMN "jealousy_score" smallint DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "npcs" ADD COLUMN "faction_name" text;--> statement-breakpoint
ALTER TABLE "npcs" ADD CONSTRAINT "npcs_affection_score_check" CHECK ("npcs"."affection_score" between -10 and 10);--> statement-breakpoint
ALTER TABLE "npcs" ADD CONSTRAINT "npcs_jealousy_score_check" CHECK ("npcs"."jealousy_score" between -10 and 10);