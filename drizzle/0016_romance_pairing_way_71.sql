ALTER TABLE "worlds" ADD COLUMN "player_romance_pairing" text DEFAULT 'man_with_woman_only' NOT NULL;--> statement-breakpoint
ALTER TABLE "worlds" ADD COLUMN "npc_romance_pairing" text DEFAULT 'woman_woman_and_man_woman_only' NOT NULL;--> statement-breakpoint
ALTER TABLE "worlds" ADD CONSTRAINT "worlds_player_romance_pairing_check" CHECK ("worlds"."player_romance_pairing" in ('man_with_woman_only'));--> statement-breakpoint
ALTER TABLE "worlds" ADD CONSTRAINT "worlds_npc_romance_pairing_check" CHECK ("worlds"."npc_romance_pairing" in ('woman_woman_and_man_woman_only'));