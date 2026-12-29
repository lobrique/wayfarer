ALTER TABLE "worlds" ADD COLUMN "magic_tech_level" smallint DEFAULT 50 NOT NULL;--> statement-breakpoint
ALTER TABLE "worlds" ADD COLUMN "central_conflict" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "worlds" ADD CONSTRAINT "worlds_magic_tech_level_check" CHECK ("worlds"."magic_tech_level" between 0 and 100);