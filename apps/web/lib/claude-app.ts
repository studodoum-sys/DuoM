// How one server gets into the Claude app (web, desktop, phone), for its page. Read in Claude's own help, 2026-12-26:
// support.claude.com/en/articles/11175166 and claude.com/docs/connectors/custom/add-unlisted.
import directory from "./claude-directory.json" with { type: "json" };
import { configKey, installOptions, type ServerJson } from "./install-config.ts";

// shortcut: Claude's public list of connectors as of 2026-12-26 (address: its listing's id), copied by scripts/claude-directory.mjs.
// A connector added since then is offered by its address, which works too; run the script again now and then.
const LISTED: Record<string, string | undefined> = directory;

// `i`: which of the page's install options (installOptions) the steps are for.
export type ClaudeApp = { way: "listed" | "address"; i: number; href: string } | { way: "desktop"; i: number } | null;

export const addressKey = (url: string) => {
  const u = URL.parse(url);
  return u ? u.host + u.pathname.replace(/\/+$/, "") + u.search : "";
};

export function claudeApp(s: ServerJson, title: string): ClaudeApp {
  const options = installOptions(s).map((o, i) => ({ l: o.launch, i }));
  // Claude's cloud calls the server, so it takes public https addresses on the usual port. `{tenant}` in an address is for the person to fill in.
  const remotes = options.flatMap(({ l, i }) => (l.type !== "stdio" && !/[{}<>]/.test(l.url) && /^https:$/.test(URL.parse(l.url)?.protocol ?? "") && !URL.parse(l.url)?.port ? [{ l, i }] : []));
  for (const { l, i } of remotes) {
    const id = LISTED[addressKey(l.url)];
    if (id) return { way: "listed", i, href: `https://claude.ai/directory/${id}` };
  }
  const best = remotes.find(({ l }) => l.type === "http") ?? remotes[0];
  if (best) {
    const q = new URLSearchParams({ modal: "add-custom-connector", connectorName: title || configKey(s), connectorUrl: best.l.url });
    return { way: "address", i: best.i, href: `https://claude.ai/customize/connectors?${q}` };
  }
  const local = options.find(({ l }) => l.type === "stdio");
  return local ? { way: "desktop", i: local.i } : null;
}
