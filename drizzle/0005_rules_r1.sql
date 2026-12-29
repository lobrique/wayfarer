ALTER TABLE "worlds" ADD COLUMN "tone_custom" text;--> statement-breakpoint
ALTER TABLE "worlds" ADD COLUMN "turn_length" text;--> statement-breakpoint
ALTER TABLE "worlds" ADD COLUMN "turn_length_adaptive" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "worlds" ADD COLUMN "tap_to_roll" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "worlds" ADD COLUMN "model_usage_stop" text;--> statement-breakpoint
ALTER TABLE "worlds" ADD COLUMN "undo_used_this_turn" boolean DEFAULT false NOT NULL;--> statement-breakpoint
UPDATE "worlds" SET
  "model_usage_stop" = CASE "model_usage_tier"
    WHEN 1 THEN 'saver'
    WHEN 2 THEN 'balanced'
    WHEN 3 THEN 'rich'
  END,
  "turn_length" = "pacing",
  "tone_custom" = CASE
    WHEN "tone" IN ('Grounded & Literary', 'Gritty & Noir', 'Pulpy & Cinematic', 'Cozy & Relaxed') THEN NULL
    ELSE "tone"
  END;--> statement-breakpoint
ALTER TABLE "worlds" ALTER COLUMN "model_usage_stop" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "worlds" ALTER COLUMN "turn_length" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "worlds" DROP CONSTRAINT "worlds_pacing_check";--> statement-breakpoint
ALTER TABLE "worlds" DROP CONSTRAINT "worlds_model_usage_tier_check";--> statement-breakpoint
ALTER TABLE "worlds" DROP COLUMN "pacing";--> statement-breakpoint
ALTER TABLE "worlds" DROP COLUMN "model_usage_tier";--> statement-breakpoint
ALTER TABLE "worlds" ADD CONSTRAINT "worlds_turn_length_check" CHECK ("worlds"."turn_length" in ('snappy', 'novel'));--> statement-breakpoint
ALTER TABLE "worlds" ADD CONSTRAINT "worlds_model_usage_stop_check" CHECK ("worlds"."model_usage_stop" in ('saver', 'balanced', 'rich', 'max'));