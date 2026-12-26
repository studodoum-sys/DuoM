import Link from "next/link";
import { notFound } from "next/navigation";
import { GROUPS } from "./content";

const TITLE = "MCP 안내";
const DESCRIPTION = "클로드에 노션, 한글 파일, 피그마, 옵시디언, 블렌더를 연결하는 법과 MCP 서버 설치, 설치 전 보안 확인을 정리했어요.";

export async function generateMetadata({ params }: PageProps<"/[lang]/guides">) {
  if ((await params).lang !== "ko") return {};
  return { title: TITLE, description: DESCRIPTION, alternates: { canonical: "/ko/guides" } };
}

export default async function GuidesPage({ params }: PageProps<"/[lang]/guides">) {
  if ((await params).lang !== "ko") notFound();
  return (
    <div className="max-w-3xl space-y-8 pt-2 sm:pt-6">
      <header className="space-y-2">
        <h1 className="page-title">{TITLE}</h1>
        <p className="text-muted">{DESCRIPTION}</p>
      </header>
      {GROUPS.map((group) => (
        <section key={group.title}>
          <h2 className="mb-2 text-[20px] font-semibold">{group.title}</h2>
          <ul className="divide-y divide-line">
            {group.guides.map((g) => (
              <li key={g.slug}>
                <Link href={`/ko/guides/${g.slug}`} className="group block space-y-1 py-4">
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
