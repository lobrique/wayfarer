CREATE TABLE "illustration_jobs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"world_id" uuid NOT NULL,
	"beat_id" text NOT NULL,
	"brief_hash" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"asset_url" text,
	"error" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "illustration_jobs_world_beat_unique" UNIQUE("world_id","beat_id"),
	CONSTRAINT "illustration_jobs_status_check" CHECK ("illustration_jobs"."status" in ('pending', 'running', 'ready', 'failed'))
);
--> statement-breakpoint
ALTER TABLE "worlds" ADD COLUMN "illustrations_enabled" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "illustration_jobs" ADD CONSTRAINT "illustration_jobs_world_id_worlds_id_fk" FOREIGN KEY ("world_id") REFERENCES "public"."worlds"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "illustration_jobs_world_brief_hash_unique" ON "illustration_jobs" USING btree ("world_id","brief_hash");--> statement-breakpoint
CREATE INDEX "illustration_jobs_world_id_idx" ON "illustration_jobs" USING btree ("world_id");