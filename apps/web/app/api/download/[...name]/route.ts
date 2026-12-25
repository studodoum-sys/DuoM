import { decodeSegment } from "@/lib/segment";
import { connection } from "next/server";
import { guard, notFound } from "@/lib/api-guard";
import { getItem } from "@/lib/catalog";
import { skillInstall } from "@/lib/item-install";
import { safeFetch } from "@/lib/safe-fetch";
import { zip } from "@/lib/zip";

const MAX_FILES = 80;
const MAX_BYTES = 8 * 1024 * 1024;

// GET /api/download/skill/{owner}/{repo}/{name}: the skill folder as a .zip, at the commit DuoM checked, with its
// license and a DUOM-SOURCE.txt saying where it came from. Same anonymous rate limit as the API.
export async function GET(req: Request, { params }: RouteContext<"/api/download/[...name]">) {
  await connection();
  const g = await guard(req);
  if (g instanceof Response) return g;
  const s = await getItem((await params).name.map(decodeSegment).join("/"));
  if (!s || s.status !== "active" || s.content?.kind !== "skill" || s.content.files.length > MAX_FILES) return notFound();
  const slug = s.name.split("/").pop()!;
  const plan = skillInstall(s.content, slug, "claude-code", s.license);
  if (!("files" in plan)) return notFound();
  // Sizes as they were when DuoM read the skill: all files are held in memory at once.
  if (plan.files.reduce((n, f) => n + f.size, 0) > MAX_BYTES) return Response.json({ error: "too_large" }, { status: 422 });
  let total = 0;
  const got = await Promise.all(
    plan.files.map(async (f) => {
      const r = await safeFetch(f.url, { maxBytes: MAX_BYTES, timeoutMs: 10_000 });
      total += r?.body.length ?? 0;
      return r && { path: `${slug}/${f.path}`, data: r.body };
    }),
  );
  if (got.some((f) => !f) || total > MAX_BYTES) return Response.json({ error: "fetch_failed" }, { status: 502 });
  const body = zip([...got.map((f) => f!), { path: `${slug}/${plan.notice.path}`, data: plan.notice.text }]);
  return new Response(new Uint8Array(body), {
    headers: {
      "content-type": "application/zip",
      "content-disposition": `attachment; filename="${slug.replace(/[^\w.-]/g, "_")}.zip"`,
      "cache-control": "public, max-age=86400", // pinned commit: the bytes do not change until DuoM re-checks the skill
    },
  });
}
