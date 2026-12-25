ALTER TABLE "user" ADD COLUMN "quiet_mailed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN "quiet_mail_off" boolean DEFAULT false NOT NULL;