ALTER TABLE "items" ADD COLUMN "deps" jsonb;--> statement-breakpoint
ALTER TABLE "items" ADD COLUMN "deps_version" text;--> statement-breakpoint
ALTER TABLE "items" ADD COLUMN "deps_checked_at" timestamp with time zone;