ALTER TABLE "servers" ADD COLUMN "icon_source" text;--> statement-breakpoint
ALTER TABLE "servers" ADD COLUMN "icon_hash" text;--> statement-breakpoint
ALTER TABLE "servers" ADD COLUMN "icon_checked_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "servers" ADD COLUMN "readme_md" text;--> statement-breakpoint
ALTER TABLE "servers" ADD COLUMN "readme_fetched_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "github_login" text;--> statement-breakpoint
UPDATE "servers" SET "icon" = NULL;