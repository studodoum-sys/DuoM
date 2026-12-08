ALTER TABLE "items" ADD COLUMN "code_signals" jsonb;--> statement-breakpoint
ALTER TABLE "items" ADD COLUMN "code_checked_version" text;--> statement-breakpoint
ALTER TABLE "items" ADD COLUMN "code_checked_at" timestamp with time zone;