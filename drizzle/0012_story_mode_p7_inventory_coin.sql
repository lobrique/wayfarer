ALTER TABLE "characters" ADD COLUMN "coin_balance" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "inventory_items" ADD COLUMN "is_usable" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "inventory_items" ADD COLUMN "use_effect" text;--> statement-breakpoint
ALTER TABLE "characters" ADD CONSTRAINT "characters_coin_balance_check" CHECK ("characters"."coin_balance" >= 0);--> statement-breakpoint
ALTER TABLE "inventory_items" ADD CONSTRAINT "inventory_items_use_effect_check" CHECK (("inventory_items"."is_usable" = false and "inventory_items"."use_effect" is null) or ("inventory_items"."is_usable" = true and "inventory_items"."use_effect" is not null));