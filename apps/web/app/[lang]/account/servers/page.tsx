import { redirect } from "next/navigation";
import { Suspense } from "react";
import { watchEnabled, watchedServers } from "@/app/watch-actions";
import { getSession } from "@/lib/auth";
import { getItem, getItems, watchPicks } from "@/lib/catalog";
import { safeNext } from "@/lib/format";
import { getT } from "@/lib/i18n/server";
import { myServers } from "@/lib/my-servers";
import { gainsBetween } from "@/lib/pins";
import { installedPackage } from "@/lib/watch";
import { MyServers } from "./my-servers";

export async function generateMetadata() {
  return { title: (await getT()).mine.h1, robots: { index: false } };
}

export default function MyServersPage({ searchParams }: PageProps<"/[lang]/account/servers">) {
  return (
    <Suspense fallback={<div className="min-h-[70vh]" />}>
      <Mine searchParams={searchParams} />
    </Suspense>
  );
}

// next: the page a new account came for (lib/format.ts). From a server's page, that server is offered first.
async function Mine({ searchParams }: Pick<PageProps<"/[lang]/account/servers">, "searchParams">) {
  const { next } = await searchParams;
  const back = safeNext(typeof next === "string" ? next : null);
  if (!(await getSession())) redirect("/sign-in?next=/account/servers");
  if (!(await watchEnabled())) redirect("/account");
  const list = await watchedServers();
  const from = /^(?:\/(?:ko|ja|zh))?\/servers\/([^?#]+)/.exec(back)?.[1];
  const [found, picks, seen] = await Promise.all([getItems(list.map((w) => w.name)), watchPicks(), from ? getItem(from) : null]);
  const first = seen?.type === "mcp" && seen.status === "active" && seen.listed && installedPackage(seen.serverJson) ? [{ name: seen.name, title: seen.title ?? seen.name, icon: seen.icon }] : [];
  const popular = [...first, ...picks.filter((p) => p.name !== first[0]?.name)].slice(0, picks.length);
  const servers = await Promise.all(myServers(list, found).map(async (s) => ({ ...s, gains: s.problem?.to && !s.problem.malware ? await gainsBetween(s.problem.pkg, s.problem.from, s.problem.to) : null })));
  return <MyServers servers={servers} popular={popular} back={back} />;
}
