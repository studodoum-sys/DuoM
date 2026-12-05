-- One catalog table for every item type (mcp, skill, stack, rule, ...). Existing rows are MCP servers.
CREATE EXTENSION IF NOT EXISTS pg_trgm;--> statement-breakpoint
ALTER TABLE "servers" RENAME TO "items";--> statement-breakpoint
ALTER TABLE "items" ADD COLUMN "type" text DEFAULT 'mcp' NOT NULL;--> statement-breakpoint
ALTER TABLE "items" ADD COLUMN "content" jsonb;--> statement-breakpoint
ALTER TABLE "items" ADD COLUMN "license" text;--> statement-breakpoint
ALTER TABLE "items" ALTER COLUMN "server_json" DROP NOT NULL;--> statement-breakpoint
CREATE INDEX "items_type_index" ON "items" USING btree ("type");--> statement-breakpoint
CREATE INDEX "items_featured_popularity_registry_updated_at_index" ON "items" USING btree ("featured" DESC NULLS LAST,"popularity" DESC NULLS LAST,"registry_updated_at" DESC NULLS LAST);--> statement-breakpoint
CREATE INDEX "items_search_trgm" ON "items" USING gin (("title" || ' ' || "name" || ' ' || "description") gin_trgm_ops);
