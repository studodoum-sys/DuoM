import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { Code } from "@/app/code";
import { PickRow } from "@/app/picks";
import { Split } from "@/app/split";
import { videoCards } from "@/lib/catalog";
import { getT } from "@/lib/i18n/server";
import { OG_IMAGE } from "@/lib/site";
import { TOOLS, VIDEOS } from "@/lib/videos";

const TITLE = "영상에 나온 클로드 도구 모음";
const DESCRIPTION = "DuoM 유튜브 쇼츠에 나온 무료 MCP와 스킬을 영상별로 모았어요. 무엇을 하는지, 준비할 것과 위험 신호를 보고 클로드에 붙여 보세요.";

export async function generateMetadata({ params }: PageProps<"/[lang]/v">) {
  if ((await params).lang !== "ko") return {};
  return { title: TITLE, description: DESCRIPTION, alternates: { canonical: "/ko/v" }, openGraph: { title: TITLE, description: DESCRIPTION, images: [OG_IMAGE] } };
}

export default async function VideosPage({ params }: PageProps<"/[lang]/v">) {
  if ((await params).lang !== "ko") notFound();
  const t = await getT();
  return (
    <Split
      side={
        <div className="space-y-4 text-pretty text-[15px] leading-relaxed text-muted">
          <h1 className="page-title text-balance text-fg">영상에 나온 도구</h1>
          <p>영상별로 모았어요. 도구를 누르면 설치 방법이 나와요.</p>
          <p>휴대폰으로 보고 있다면, 컴퓨터에서 <span className="whitespace-nowrap text-fg">duom.cloud/v</span>를 여세요.</p>
          <p className="text-[14px] leading-6">도구는 무료예요. 클로드 요금은 따로예요. 위험 신호가 없다고 안전한 것은 아니에요.</p>
        </div>
      }
    >
      <Suspense fallback={<p className="min-h-[60vh] text-muted">{t.common.loading}</p>}>
        <Videos />
      </Suspense>
    </Split>
  );
}

function InstallAll({ picks }: { picks: { name: string; title: string }[] }) {
  const together = picks.filter((p) => !TOOLS[p.name].alone);
  const alone = picks.filter((p) => TOOLS[p.name].alone).map((p) => p.title);
  if (together.length < 2) return null;
  return (
    <details className="text-[14px] text-muted">
      <summary className="w-fit cursor-pointer py-1 hover:text-fg">{together.length}개 한 번에 설치하기</summary>
      <p className="py-2">
        Claude Code를 쓴다면 터미널에 붙여 넣으세요. Node.js가 필요해요.
        {alone.length > 0 && ` ${alone.join(", ")}은 직접 적을 것이 있어서 따로 설치하세요.`}
      </p>
      <Code wrap text={`npx @duom/cli add ${together.map((p) => p.name).join(" ")} --client claude-code`} />
    </details>
  );
}

async function Videos() {
  await connection(); // DB rows hold Date objects: render at request time
  const [cards, t] = await Promise.all([videoCards(), getT()]);
  // As on /start: a tool that gets a high risk signal leaves the page by itself.
  const shown = VIDEOS.map((v) => ({ ...v, picks: v.tools.flatMap((name) => cards.find((c) => c.name === name && c.signalLevel !== "high") ?? []) })).filter((v) => v.picks.length);
  return shown.map((v) => (
    <section key={v.id} id={v.id} className="mt-14 scroll-mt-32 first:mt-0">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className="text-pretty text-[20px] font-semibold tracking-[-0.01em]">{v.title}</h2>
        <a href={`https://www.youtube.com/shorts/${v.id}`} target="_blank" rel="noopener noreferrer" className="text-[14px] text-muted underline-offset-4 hover:text-fg hover:underline">
          영상 보기
        </a>
      </div>
      <ul className="mt-3 divide-y divide-line">
        {v.picks.map((card) => {
          const { why, needs } = TOOLS[card.name];
          return <PickRow key={card.name} card={card} why={why} needs={needs && `준비할 것: ${needs}`} t={t} />;
        })}
      </ul>
      <InstallAll picks={v.picks} />
    </section>
  ));
}
