CREATE TABLE "mcp_calls" (
	"day" text NOT NULL,
	"tool" text NOT NULL,
	"calls" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "mcp_calls_day_tool_pk" PRIMARY KEY("day","tool")
);
