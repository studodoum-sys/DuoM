import { getLang, getT } from "@/lib/i18n/server";
import { langAlternates } from "@/lib/i18n/config";
import { CHANGELOG } from "@/lib/changelog";
import { ChangelogList } from "./list";

export async function generateMetadata() {
  const t = await getT();
  return { title: t.changelog.title, description: t.changelog.lead, alternates: langAlternates("/changelog", await getLang()) };
}

export default async function ChangelogPage() {
  const lang = await getLang();
  const entries = CHANGELOG.map(({ id, date, areas, doc }) => {
    const d = doc[lang];
    return { id, date, areas, title: d.title, summary: d.summary, text: [d.title, d.summary, ...d.changes, d.why].join(" ") };
  });
  return <ChangelogList entries={entries} />;
}
