ALTER TABLE "worlds" ADD COLUMN "title_seed" integer;--> statement-breakpoint
ALTER TABLE "worlds" ADD COLUMN "banner_seed" integer;--> statement-breakpoint
ALTER TABLE "worlds" ADD COLUMN "last_played_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "worlds" ADD COLUMN "last_teaser" text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE "worlds" ADD COLUMN "deleted_at" timestamp with time zone;--> statement-breakpoint
UPDATE "worlds" SET
  "title_seed" = abs(hashtext("id"::text || ':title')),
  "banner_seed" = abs(hashtext("id"::text || ':banner')),
  "last_played_at" = "updated_at"
WHERE "title_seed" IS NULL;--> statement-breakpoint
ALTER TABLE "worlds" ALTER COLUMN "title_seed" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "worlds" ALTER COLUMN "banner_seed" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "worlds" ALTER COLUMN "last_played_at" SET NOT NULL;--> statement-breakpoint
CREATE INDEX "worlds_last_played_at_idx" ON "worlds" USING btree ("last_played_at" DESC NULLS LAST);--> statement-breakpoint
CREATE UNIQUE INDEX "worlds_user_title_active_unique" ON "worlds" USING btree ("user_id",lower("title")) WHERE "worlds"."deleted_at" is null;