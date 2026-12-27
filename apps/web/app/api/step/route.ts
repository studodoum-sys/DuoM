import { cappedBody } from "@/lib/body";
import { BOT } from "@/lib/bot";
import { clientIp } from "@/lib/client-ip";
import { count } from "@/lib/count";
import { hit } from "@/lib/limit";
import { z } from "zod";
import { stepNames, stepsEnabled } from "@/lib/step";

const stepName = z.enum(stepNames);

export async function POST(req: Request) {
  const h = req.headers;
  const empty = new Response(null, { status: 204 });
  if (h.get("sec-fetch-site") !== "same-origin" || h.has("x-duom-test") || BOT.test(h.get("user-agent") ?? "")) return empty;
  if (stepsEnabled(Date.now()) && hit(`step:${clientIp(h)}`, 60)) {
    const step = stepName.safeParse(await cappedBody(req, 6).catch(() => null));
    if (step.success) count(`step:${step.data}`);
  }
  return empty;
}
