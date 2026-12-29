ALTER TABLE "worlds" ADD COLUMN "heat_level" text DEFAULT 'fade_to_black' NOT NULL;--> statement-breakpoint
ALTER TABLE "worlds" ADD COLUMN "romance_pacing" text DEFAULT 'steady' NOT NULL;--> statement-breakpoint
ALTER TABLE "worlds" ADD COLUMN "love_interest_mode" text DEFAULT 'single' NOT NULL;--> statement-breakpoint
ALTER TABLE "worlds" ADD CONSTRAINT "worlds_heat_level_check" CHECK ("worlds"."heat_level" in ('fade_to_black', 'steamy', 'explicit'));--> statement-breakpoint
ALTER TABLE "worlds" ADD CONSTRAINT "worlds_romance_pacing_check" CHECK ("worlds"."romance_pacing" in ('slow_burn', 'steady', 'fast'));--> statement-breakpoint
ALTER TABLE "worlds" ADD CONSTRAINT "worlds_love_interest_mode_check" CHECK ("worlds"."love_interest_mode" in ('single', 'triangle', 'harem'));