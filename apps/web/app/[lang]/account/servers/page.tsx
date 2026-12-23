import { redirect } from "next/navigation";
import { Suspense } from "react";
import { watchEnabled, watchedServers } from "@/app/watch-actions";
import { getSession } from "@/lib/auth";
import { getItems, watchPicks } from "@/lib/catalog";
import { getT } from "@/lib/i18n/server";
import { myServers } from "@/lib/my-servers";
import { gainsBetween } from "@/lib/pins";
import { MyServers } from "./my-servers";

export async function generateMetadata() {
  return { title: (await getT()).mine.h1, robots: { index: false } };
}

export default function MyServersPage() {
  return (
    <Suspense fallback={<div className="min-h-[70vh]" />}>
      <Mine />
    </Suspense>
  );
}

async function Mine() {
  if (!(await getSession())) redirect("/sign-in?next=/account/servers");
  if (!(await watchEnabled())) redirect("/account");
  const names = (await watchedServers()).map((w) => w.name);
  const [found, popular] = await Promise.all([getItems(names), watchPicks()]);
  const servers = await Promise.all(myServers(names, found).map(async (s) => ({ ...s, gains: s.problem?.to && !s.problem.malware ? await gainsBetween(s.problem.pkg, s.problem.from, s.problem.to) : null })));
  return <MyServers servers={servers} popular={popular} />;
}
