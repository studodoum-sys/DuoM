import Link from "next/link";
import { langAlternates } from "@/lib/i18n/config";
import { getLang } from "@/lib/i18n/server";
import { OG_IMAGE } from "@/lib/site";
import { ERROR_GUIDES } from "../errors/content";
import { GROUPS } from "./content";
import { EN_GUIDES } from "./en";

type Row = { href: string; title: string; description: string };
const KO = {
  title: "MCP 안내",
  description: "네이버, 카카오 같은 한국 서비스의 공식 서버, 클로드에 노션과 한글 파일을 연결하는 법, 설치 전 보안 확인을 정리했어요.",
  groups: GROUPS.map((g) => ({ title: g.title, rows: g.guides.map((x): Row => ({ href: `/ko/guides/${x.slug}`, title: x.title, description: x.description })) })),
};
// Japanese and Chinese readers get the English guides.
const enRows = (make: boolean) => EN_GUIDES.filter((x) => !!x.make === make).map((x): Row => ({ href: `/guides/${x.slug}`, title: x.title, description: x.description }));
const EN: typeof KO = {
  title: "Claude guides",
  description: "How to connect Claude to your apps and make things with it, with the exact prompts, what came out when we tried them, and fixes for connections that fail.",
  groups: [
    { title: "Connect Claude to an app", rows: enRows(false) },
    { title: "Make something with Claude", rows: enRows(true) },
    { title: "Fix a connection", rows: ERROR_GUIDES.map((x) => ({ href: `/errors/${x.slug}`, title: x.en.title, description: x.en.description })) },
  ],
};

export async function generateMetadata() {
  const lang = await getLang();
  const { title, description } = lang === "ko" ? KO : EN;
  return { title, description, alternates: langAlternates("/guides", lang), openGraph: { title, description, images: [OG_IMAGE] } };
}

export default async function GuidesPage() {
  const list = (await getLang()) === "ko" ? KO : EN;
  return (
    <div className="max-w-3xl space-y-8 pt-2 sm:pt-6">
      <header className="space-y-2">
        <h1 className="page-title">{list.title}</h1>
        <p className="text-muted">{list.description}</p>
      </header>
      {list.groups.map((group) => (
        <section key={group.title}>
          <h2 className="mb-2 text-[20px] font-semibold">{group.title}</h2>
          <ul className="divide-y divide-line">
            {group.rows.map((g) => (
              <li key={g.href}>
                <Link href={g.href} className="group block space-y-1 py-4">
                  <span className="block font-semibold underline-offset-4 group-hover:underline">{g.title}</span>
                  <span className="block text-pretty text-[14px] text-muted">{g.description}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
