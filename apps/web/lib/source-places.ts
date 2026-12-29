// Where a package's public source may be, for lib/source-check.ts.
import { z } from "zod";
import { within } from "./within.ts";

export const HEADERS = { "user-agent": "duom" };
export const ask = async (url: string, headers: Record<string, string> = HEADERS): Promise<{ status: number; body: unknown } | null> =>
  within(20_000, fetch(url, { headers, signal: AbortSignal.timeout(20_000) }).then(async (r) => ({ status: r.status, body: r.ok ? await r.json() : null })).catch(() => null));

// Throws when GitHub gives no answer (its hourly limit, an old token, an error): the package is asked about again another
// night, while "no source" would be kept for good.
async function github(path: string) {
  const res = await ask(`https://api.github.com/repos/${path}`, { ...HEADERS, ...(process.env.GITHUB_TOKEN ? { authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}) });
  if (!res || ![200, 404, 409, 422, 451].includes(res.status)) throw new Error(`GitHub answered ${res?.status ?? "nothing"}`);
  return res.body;
}

const Commits = z.array(z.object({ sha: z.string() })).min(1);
const Compared = z.object({ status: z.enum(["behind", "identical", "ahead", "diverged"]) });

// The tags a release usually gets.
export const tagsOf = (id: string, version: string) => {
  const short = id.split("/").pop() ?? id;
  return [`v${version}`, version, `${id}@${version}`, `${short}@${version}`, `${short}-v${version}`, `${short}/v${version}`];
};

// Where the source of this version may be, the surest place first. A commit the package names itself counts only when it is
// part of the repository's main line: GitHub also answers for commits of anybody's fork under the repository's address.
export async function* places(repo: string, id: string, version: string, at: number, head: string | undefined) {
  for (const tag of tagsOf(id, version)) yield `refs/tags/${tag}`;
  if (head && /^[0-9a-f]{40}$/.test(head)) {
    const said = Compared.safeParse(await github(`${repo}/compare/HEAD...${head}?per_page=1`)).data?.status;
    if (said === "behind" || said === "identical") yield head;
  }
  const then = Commits.safeParse(await github(`${repo}/commits?per_page=1&until=${new Date(at + 86_400_000).toISOString()}`)).data?.[0].sha;
  if (then && then !== head) yield then;
}
