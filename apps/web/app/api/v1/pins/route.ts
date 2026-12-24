import { connection } from "next/server";
import { badRequest, guard, ok, tooLarge } from "@/lib/api-guard";
import { auditBody, cappedBody } from "@/lib/body";
import { pinsFor } from "@/lib/pins";

// POST /api/v1/pins {servers: [{key}]}: the version to pin each npm or PyPI package to. /check sends keys it has already
// sent to /api/v1/audit, nothing else.
export async function POST(req: Request) {
  await connection();
  const g = await guard(req);
  if (g instanceof Response) return g;
  const sent = await cappedBody(req).catch(() => "");
  if (sent === null) return tooLarge();
  const body = auditBody(sent);
  if (!body) return badRequest("Send {servers: [{key}]}");
  return ok({ results: await pinsFor(body.servers) });
}
