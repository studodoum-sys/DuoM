CREATE TABLE "watches" (
	"user_id" text NOT NULL,
	"item_name" text NOT NULL,
	"lang" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"sent_key" text NOT NULL,
	"sent_at" timestamp with time zone,
	CONSTRAINT "watches_user_id_item_name_pk" PRIMARY KEY("user_id","item_name")
);
--> statement-breakpoint
ALTER TABLE "watches" ADD CONSTRAINT "watches_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;