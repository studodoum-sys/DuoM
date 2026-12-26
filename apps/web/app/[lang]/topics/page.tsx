import Link from "@/app/lang-link";
import { langAlternates } from "@/lib/i18n/config";
import { getLang, getT } from "@/lib/i18n/server";
import { TOPICS, topicLabel } from "@/lib/topics";

export async function generateMetadata() {
  const [{ topics: c }, lang] = await Promise.all([getT(), getLang()]);
  return { title: c.indexTitle, description: c.indexLead, alternates: langAlternates("/topics", lang) };
}

export default async function TopicsPage() {
  const [{ topics: c }, lang] = await Promise.all([getT(), getLang()]);
  return (
    <div className="pt-2 sm:pt-6">
      <h1 className="page-title">{c.indexTitle}</h1>
      <p className="mt-3 max-w-2xl text-pretty text-[15px] leading-relaxed text-muted">{c.indexLead}</p>
      <ul className="mt-10 grid grid-cols-2 gap-x-6 sm:grid-cols-3 lg:grid-cols-5">
        {TOPICS.map((x) => (
          <li key={x.slug}>
            <Link href={`/topics/${x.slug}`} className="block py-2.5 text-[16px] font-medium underline-offset-4 hover:underline">
              {topicLabel(x, lang)}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
