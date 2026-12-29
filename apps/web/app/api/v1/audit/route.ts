import { connection } from "next/server";
import { badRequest, guard, ok, tooLarge } from "@/lib/api-guard";
import { auditServers } from "@/lib/audit";
import { auditBody, cappedBody } from "@/lib/body";
import { CHECK_FROM, count } from "@/lib/count";

// POST /api/v1/audit {servers: [{key, version?}]}: the MCP servers already set up on someone's computer (`npx @duom/cli
// audit`, the GitHub Action, /check). Only those keys and versions are sent: no paths, keys or environment values.
export async function POST(req: Request) {
  await connection();
  const g = await guard(req);
  if (g instanceof Response) return g;
  const sent = await cappedBody(req).catch(() => "");
  if (sent === null) return tooLarge();
  const body = auditBody(sent);
  if (!body) return badRequest("Send {servers: [{key, version?}]}");
  const results = await auditServers(body.servers, body.from === "web" || body.from === "example");
  // Our own checks after a deploy say so, or they would look like visitors in the daily numbers.
  if (results.length && !req.headers.has("x-duom-test")) count(`check:${CHECK_FROM.find((f) => f === body.from) ?? "cli"}`);
  return ok({ results });
}
