CREATE INDEX "items_skill_owner" ON "items" USING btree ("owner_name") WHERE "items"."type" = 'skill';--> statement-breakpoint
-- Cleaning up only after 20% of the rows changed (the default) left the small list indexes unusable on their own: counts read the whole 213 MB table.
ALTER TABLE "items" SET (autovacuum_vacuum_scale_factor = 0.05);