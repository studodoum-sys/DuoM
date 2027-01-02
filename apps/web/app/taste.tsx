import { cacheLife, cacheTag } from "next/cache";
import { connection } from "next/server";
import type { ReactNode } from "react";
import { CATALOG_TAG, getItems, WATCH_PICKS } from "@/lib/catalog";
import { getDict } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/config";
import { getLang } from "@/lib/i18n/server";
import { myServers } from "@/lib/my-servers";
import { packagesOf, savedReading } from "@/lib/reading";
import { safetyAnswer } from "@/lib/safety-answer";
import { tasteFacts } from "@/lib/taste";
import { TastePicker, type Taste as One } from "./taste-picker";

// What DuoM already knows about these servers: nothing is asked or read when a visitor presses one.
async function tastes(names: string[], lang: Locale): Promise<One[]> {
  "use cache";
  cacheTag(CATALOG_TAG);
  const t = getDict(lang);
  const found = await getItems(names);
  const mine = new Map(myServers(names.map((name) => ({ name, version: null, sentKey: "" })), found).map((s) => [s.name, s]));
  const all = await Promise.all(
    names.map(async (name): Promise<One[]> => {
      const [it, own] = [found.get(name), mine.get(name)];
      if (!it || !own?.checked) return [];
      const [pkg] = packagesOf(it.serverJson);
      const read = pkg?.version && (await savedReading(pkg.type, pkg.id, pkg.version, true));
      const p = own.problem;
      return [{ name, title: it.title ?? own.title, icon: it.icon, problem: p && { severity: p.severity, from: p.from, to: p.malware ? null : p.to, malware: p.malware }, answer: safetyAnswer(it, t.safe, lang).found, facts: read ? tasteFacts(read, t.taste) : [] }];
    }),
  );
  // No facts at all: the file store did not answer. Ask again soon.
  if (all.flat().some((x) => x.facts.length)) cacheLife("days");
  else cacheLife("minutes");
  return all.flat();
}

// On guides and server pages, where visitors arrive. first: the servers the guide connects, the first of them already open.
// skip: the server whose page this is. children: shown when there is nothing to offer.
export async function Taste({ first = [], skip, children = null }: { first?: string[]; skip?: string; children?: ReactNode }) {
  await connection(); // not while building, which has no file store
  const lang = await getLang();
  const [own, known] = await Promise.all([first.length ? tastes(first, lang) : [], tastes(WATCH_PICKS, lang)]);
  // Without a fact there is nothing to see: Playwright's package only loads another one.
  const picks = [...own, ...known.filter((k) => k.facts.length && k.name !== skip && !own.some((o) => o.name === k.name))].slice(0, 6);
  return picks.length > 1 ? <TastePicker picks={picks} open={own[0]?.name ?? null} /> : children;
}
