ALTER TABLE "user" ADD COLUMN "fix_mailed" text[] DEFAULT '{}' NOT NULL;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "fix_mail_off" boolean DEFAULT false NOT NULL;