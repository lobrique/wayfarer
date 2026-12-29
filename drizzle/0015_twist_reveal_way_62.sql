ALTER TABLE "worlds" ADD COLUMN "twist_reveal_mode" text DEFAULT 'sealed' NOT NULL;--> statement-breakpoint
ALTER TABLE "worlds" ADD COLUMN "twist_reveal_earn" text DEFAULT 'discovery_first' NOT NULL;--> statement-breakpoint
ALTER TABLE "worlds" ADD COLUMN "twist_reveal_note" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "worlds" ADD CONSTRAINT "worlds_twist_reveal_mode_check" CHECK ("worlds"."twist_reveal_mode" in ('sealed', 'plain_sight', 'shape_hint'));--> statement-breakpoint
ALTER TABLE "worlds" ADD CONSTRAINT "worlds_twist_reveal_earn_check" CHECK ("worlds"."twist_reveal_earn" in ('discovery_first', 'relationship_gate', 'late_act'));