import { connection } from "next/server";
import { badRequest, guard, ok, tooLarge } from "@/lib/api-guard";
import { auditBody, cappedBody } from "@/lib/body";
import { gainsFor, pinsFor } from "@/lib/pins";

// POST /api/v1/pins {servers: [{key, version}]}: the version to pin each npm or PyPI package to and, with the version someone
// runs now, what the change brings (gains). /check sends keys and versions it has already sent to /api/v1/audit, nothing else.
export async function POST(req: Request) {
  await connection();
  const g = await guard(req);
  if (g instanceof Response) return g;
  const sent = await cappedBody(req).catch(() => "");
  if (sent === null) return tooLarge();
  const body = auditBody(sent);
  if (!body) return badRequest("Send {servers: [{key, version}]}");
  const pins = await pinsFor(body.servers);
  const brings = await gainsFor(body.servers, pins);
  return ok({ results: pins.map((p, i) => (brings[i] ? { ...p, gains: brings[i] } : p)) });
}
