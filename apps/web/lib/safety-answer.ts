// "Is it safe?", the first thing a server page and its search result answer: what was found and what was read. Never "yes".
import type { items } from "../db/schema.ts";
import { dateLong } from "./format.ts";
import { fmt } from "./i18n/config.ts";
import type { Dict } from "./i18n/index.ts";
import { isMalware } from "./malware.ts";

type Checked = Pick<typeof items.$inferSelect, "signals" | "signalCount" | "signalLevel" | "kinds" | "version" | "codeCheckedVersion" | "codeCheckedAt" | "codeRead" | "serverJson" | "tools" | "toolsCheckedAt">;

export function safetyAnswer(s: Checked, t: Dict["safe"], lang: string): { found: string; basis: string } {
  const found = isMalware(s.signals) ? t.malware : s.signalLevel === "high" ? t.high : s.signalCount ? fmt(t.some, { n: s.signalCount }) : s.signals.length ? fmt(t.info, { n: s.signals.length }) : t.none;
  if (s.kinds.length > 0 && s.kinds.every((k) => k === "remote")) {
    const read = s.tools && "list" in s.tools && s.toolsCheckedAt;
    return { found, basis: read ? `${t.remote} ${fmt(t.tools, { date: dateLong(read, lang) })}` : t.remote };
  }
  if (!s.codeCheckedAt || !s.codeCheckedVersion) return { found, basis: t.pending };
  // A release since then: the page still shows what the version before it does.
  if (s.codeCheckedVersion !== s.version) return { found, basis: s.codeRead ? fmt(t.older, { version: s.codeCheckedVersion, date: dateLong(s.codeCheckedAt, lang) }) : t.pending };
  // The package's version: the entry has a number of its own.
  const own = s.serverJson?.packages?.find((p) => (p.registryType === "npm" || p.registryType === "pypi") && p.version);
  const about = { version: own?.version ?? s.version, date: dateLong(s.codeCheckedAt, lang) };
  // Known vulnerabilities are looked up by npm or PyPI package only.
  return { found, basis: fmt(s.codeRead ? (own ? t.codeAndVulns : t.code) : own ? t.vulns : t.unread, about) };
}
