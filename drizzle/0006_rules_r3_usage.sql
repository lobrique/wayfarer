CREATE TABLE "user_model_usage" (
	"user_id" text PRIMARY KEY NOT NULL,
	"period_month" text NOT NULL,
	"units_used" integer DEFAULT 0 NOT NULL
);
