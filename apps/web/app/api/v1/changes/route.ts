import { connection } from "next/server";
import { badRequest, guard, ok } from "@/lib/api-guard";
import { telling } from "@/lib/changes";
import { clientIp } from "@/lib/client-ip";
import { compare, READS_A_MINUTE, versionsOf } from "@/lib/compare";
import { count } from "@/lib/count";
import { en } from "@/lib/i18n/en";
import { hit } from "@/lib/limit";
import { SITE } from "@/lib/site";
import { codeLink, compareHref, parsePackage, pickVersions } from "@/lib/versions";

const no = (status: number, error: string, message: string) => Response.json({ error, message }, { status, headers: { "access-control-allow-origin": "*", ...(status === 429 && { "retry-after": "60" }) } });

// GET /api/v1/changes?package=npm:<name>[&from=1.0.0][&to=1.2.0]: what changed in the code between two versions of any npm or
// PyPI package. Left out: to is the newest release, from the one before it.
export async function GET(req: Request) {
  await connection();
  const url = new URL(req.url);
  // The copy on Vercel answers installed CLIs. It has no room to read packages: the main site does that.
  if (process.env.VERCEL) return Response.redirect(`https://duom.cloud${url.pathname}${url.search}`, 307);
  const g = await guard(req);
  if (g instanceof Response) return g;
  const pkg = parsePackage((url.searchParams.get("package") ?? "").slice(0, 300));
  if (!pkg) return badRequest("Send ?package=npm:<name> or pypi:<name>, with from= and to= for two versions");
  const versions = await versionsOf(pkg.type, pkg.id);
  if (!versions) return no(404, "package_not_found", `${pkg.type === "npm" ? "npm" : "PyPI"} has no package ${pkg.id}, or did not answer.`);
  const asked = { from: url.searchParams.get("from") ?? pkg.version, to: url.searchParams.get("to") ?? undefined };
  for (const v of [asked.from, asked.to]) if (v && !versions.list.includes(v)) return no(404, "version_not_found", `${pkg.id} has no version ${v.slice(0, 80)}. Its newest is ${versions.latest}.`);
  const { from, to } = pickVersions(versions, asked.from, asked.to);
  if (!from || from === to) return no(400, "one_version", from ? `${to} is the same version. Name an older one.` : `${pkg.id} has only one version.`);
  const r = await compare(pkg.type, pkg.id, from, to, () => hit(`read:${clientIp(req.headers)}`, READS_A_MINUTE));
  if (r === "busy") return no(429, "busy", en.compare.busy);
  if (r === "large") return no(422, "too_large", en.compare.large);
  if (!r.a.files || !r.b.files) return no(422, "no_code", en.compare.noCode);
  count(`diff:${url.searchParams.get("client") === "cli" ? "cli" : "api"}`);
  const { a, b, changes } = r;
  return ok({
    package: `${pkg.type}:${pkg.id}`, from, to, latest: versions.latest, url: `${SITE}${compareHref(pkg, { from, to })}`,
    // In plain words, the most telling first; everything else is in changes.
    first: telling(changes, en).map((l) => ({ ...l, ...(l.at && { source: codeLink(b, l.at) }) })),
    files: { from: a.files, to: b.files },
    changes,
  });
}
