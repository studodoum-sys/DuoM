import { getAuth } from "@/lib/auth";
import { tooLarge } from "@/lib/api-guard";
import { cappedBody } from "@/lib/body";
import { clientIp } from "@/lib/client-ip";

// Better Auth limits tries by address, but reads x-forwarded-for its own way: a made-up entry in front of the real one put
// the caller in a second, shared count. It gets the one address the rest of the site uses.
const handle = async (req: Request) => {
  const headers = new Headers(req.headers);
  headers.set("x-forwarded-for", clientIp(req.headers));
  const body = req.method === "POST" ? await cappedBody(req) : undefined;
  return body === null ? tooLarge() : (await getAuth()).handler(new Request(req.url, { method: req.method, headers, body }));
};
export const GET = handle;
export const POST = handle;
