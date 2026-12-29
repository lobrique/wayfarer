ALTER TABLE "npcs" ADD COLUMN "color_index" smallint DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "npcs" ADD COLUMN "who_summary" text;--> statement-breakpoint
ALTER TABLE "npcs" ADD COLUMN "in_scene" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "npcs" ADD COLUMN "is_love_interest" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "npcs" ADD CONSTRAINT "npcs_color_index_check" CHECK ("npcs"."color_index" >= 0 and "npcs"."color_index" < 8);