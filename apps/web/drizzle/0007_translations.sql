CREATE TABLE "translations" (
	"name" text NOT NULL,
	"lang" text NOT NULL,
	"source" text NOT NULL,
	"text" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "translations_name_lang_pk" PRIMARY KEY("name","lang")
);
