import Link from "next/link";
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
    <div className="mx-auto max-w-[760px] pt-6 sm:pt-10">
      <h1 className="text-balance text-[32px] font-extrabold leading-[1.1] tracking-[-0.03em] sm:text-[44px]">{c.indexTitle}</h1>
      <p className="mt-4 max-w-2xl text-pretty text-[17px] leading-relaxed text-muted">{c.indexLead}</p>
      <ul className="mt-10 grid grid-cols-2 gap-x-6 sm:grid-cols-3">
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
