ALTER TABLE "worlds" ADD COLUMN "reading_level" text DEFAULT 'straightforward' NOT NULL;--> statement-breakpoint
UPDATE "worlds" SET "reading_level" = 'literary' WHERE "tone" = 'Grounded & Literary';--> statement-breakpoint
ALTER TABLE "worlds" ADD CONSTRAINT "worlds_reading_level_check" CHECK ("worlds"."reading_level" in ('straightforward', 'literary'));