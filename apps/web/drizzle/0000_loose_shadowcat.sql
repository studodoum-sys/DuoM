CREATE TABLE "servers" (
	"name" text PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"version" text NOT NULL,
	"repo_url" text,
	"website_url" text,
	"kinds" text[] NOT NULL,
	"status" text NOT NULL,
	"source" text DEFAULT 'official' NOT NULL,
	"featured" boolean DEFAULT false NOT NULL,
	"server_json" jsonb NOT NULL,
	"registry_updated_at" timestamp with time zone NOT NULL,
	"first_seen_at" timestamp with time zone NOT NULL,
	"owner_name" text NOT NULL,
	"owner_avatar" text,
	"icon" text,
	"auth" text,
	"category" text NOT NULL,
	"category_source" text DEFAULT 'auto' NOT NULL,
	"listed" boolean NOT NULL,
	"signals" jsonb NOT NULL,
	"signal_count" integer NOT NULL,
	"signal_level" text,
	"stars" integer,
	"weekly_downloads" integer,
	"popularity" real DEFAULT 0 NOT NULL,
	"popularity_checked_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "sync_runs" (
	"id" serial PRIMARY KEY NOT NULL,
	"started_at" timestamp with time zone NOT NULL,
	"finished_at" timestamp with time zone,
	"count" integer DEFAULT 0 NOT NULL,
	"error" text
);
--> statement-breakpoint
CREATE INDEX "servers_popularity_index" ON "servers" USING btree ("popularity");--> statement-breakpoint
CREATE INDEX "servers_registry_updated_at_index" ON "servers" USING btree ("registry_updated_at");--> statement-breakpoint
CREATE INDEX "servers_first_seen_at_index" ON "servers" USING btree ("first_seen_at");