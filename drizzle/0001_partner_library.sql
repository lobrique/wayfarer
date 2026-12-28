ALTER TABLE "npcs" ADD COLUMN "core_traits" text;--> statement-breakpoint
ALTER TABLE "npcs" ADD COLUMN "appearance_prompt" text;--> statement-breakpoint
ALTER TABLE "npcs" ADD COLUMN "reference_image_url" text;--> statement-breakpoint
ALTER TABLE "scenes" ADD COLUMN "image_url" text;--> statement-breakpoint
ALTER TABLE "scenes" ADD COLUMN "visual_prompt" text;--> statement-breakpoint
ALTER TABLE "worlds" ADD COLUMN "user_id" text DEFAULT 'primary' NOT NULL;--> statement-breakpoint
ALTER TABLE "worlds" ADD COLUMN "mechanics_mode" text DEFAULT 'full_rpg' NOT NULL;--> statement-breakpoint
CREATE INDEX "worlds_user_id_idx" ON "worlds" USING btree ("user_id");--> statement-breakpoint
ALTER TABLE "worlds" ADD CONSTRAINT "worlds_mechanics_mode_check" CHECK ("worlds"."mechanics_mode" in ('narrative_only', 'full_rpg'));