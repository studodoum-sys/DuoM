import Link from "next/link";
import { notFound } from "next/navigation";
import { GUIDES } from "./content";

const TITLE = "MCP 안내";
const DESCRIPTION = "Claude Code와 Cursor에 MCP 서버를 설치하는 법, 설치 전 보안 확인, 용도별 추천을 한국어로 정리했어요.";

export async function generateMetadata({ params }: PageProps<"/[lang]/guides">) {
  if ((await params).lang !== "ko") return {};
  return { title: TITLE, description: DESCRIPTION, alternates: { canonical: "/ko/guides" } };
}

export default async function GuidesPage({ params }: PageProps<"/[lang]/guides">) {
  if ((await params).lang !== "ko") notFound();
  return (
    <div className="max-w-3xl space-y-8 pt-4">
      <header className="space-y-2">
        <h1 className="text-3xl font-semibold">{TITLE}</h1>
        <p className="text-muted">{DESCRIPTION}</p>
      </header>
      <ul className="divide-y divide-line rounded-card border border-line">
        {GUIDES.map((g) => (
          <li key={g.slug}>
            <Link href={`/ko/guides/${g.slug}`} className="block space-y-1 px-5 py-4 hover:bg-surface">
              <span className="block font-semibold">{g.title}</span>
              <span className="block text-[14px] text-muted">{g.description}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
