import Link from "next/link";
import type { ReactNode } from "react";
import { getLang } from "@/lib/i18n/server";
import { langAlternates } from "@/lib/i18n/config";
import { OG_IMAGE } from "@/lib/site";
import { Legal } from "@/app/legal";

// A one-off count over the advisories makers publish on their own GitHub repositories, numbers frozen on 2026-12-30.
// Written in English and Korean; Japanese and Chinese show the English text (app/legal.tsx adds the note).
const PATH = "/research/mcp-security-advisories";
const TITLE = { en: "Most new MCP security advisories are missing from the public list", ko: "새 MCP 보안 문제, 대부분 공개 목록에 없어요" };
const DESC = {
  en: "From August to November, makers of MCP servers published 939 security advisories for npm and PyPI packages. 29 of them are on the public list that scanners read. Almost all of the others have no CVE number.",
  ko: "8월부터 11월까지 MCP 서버를 만든 곳들이 npm·PyPI 패키지의 보안 문제 939건을 알렸어요. 검사 도구가 읽는 공개 목록에는 29건만 있어요. 나머지는 거의 다 CVE 번호가 없어요.",
};

export async function generateMetadata() {
  const lang = await getLang();
  const l = lang === "ko" ? "ko" : "en";
  return { title: TITLE[l], description: DESC[l], alternates: langAlternates(PATH, lang), openGraph: { title: TITLE[l], description: DESC[l], images: [OG_IMAGE] } };
}

const a = (href: string, text: ReactNode) => (
  <a href={href} className="text-fg underline" target="_blank" rel="noopener noreferrer">
    {text}
  </a>
);
const to = (href: string, text: ReactNode) => (
  <Link href={href} className="text-fg underline">
    {text}
  </Link>
);
const REPO_DOCS = "https://docs.github.com/en/code-security/security-advisories/working-with-repository-security-advisories/about-repository-security-advisories";
const LIST_DOCS = "https://docs.github.com/en/code-security/security-advisories/working-with-global-security-advisories-from-the-github-advisory-database/about-the-github-advisory-database";
const OSV_DOCS = "https://google.github.io/osv.dev/data/";

// Published by makers, of these on the public list; February to December 2026.
const MONTHS: [number, number][] = [[8, 8], [37, 36], [64, 64], [61, 59], [135, 132], [100, 73], [110, 5], [151, 6], [305, 7], [373, 11], [697, 1]];
// With a CVE number, without; August to November.
const CVE: [number, number][] = [[49, 27], [890, 2]];

function Bars({ labels, rows, heads }: { labels: string[]; rows: [number, number][]; heads: [string, string, string] }) {
  const top = Math.max(...rows.map(([all]) => all));
  const row = "grid grid-cols-[5.5rem_1fr_3rem_3rem] items-center gap-x-2 sm:gap-x-3 sm:grid-cols-[8rem_1fr_5rem_5rem]";
  return (
    <div role="table" className="py-2 text-[14px]">
      <div role="row" className={`${row} pb-2 text-[12px] leading-4 text-muted`}>
        <span role="columnheader">{heads[0]}</span>
        <span aria-hidden />
        <span role="columnheader" className="text-right">{heads[1]}</span>
        <span role="columnheader" className="text-right text-fg">{heads[2]}</span>
      </div>
      {rows.map(([all, on], i) => (
        <div key={labels[i]} role="row" className={`${row} border-t border-line py-2`}>
          <span role="rowheader">{labels[i]}</span>
          <span aria-hidden className="flex h-2 gap-0.5">
            <span className="rounded-full bg-fg" style={{ width: `${(on / top) * 100}%` }} />
            <span className="rounded-full bg-fg/25" style={{ width: `${((all - on) / top) * 100}%` }} />
          </span>
          <span role="cell" className="text-right tabular-nums text-muted">{all}</span>
          <span role="cell" className="text-right font-semibold tabular-nums">{on}</span>
        </div>
      ))}
    </div>
  );
}

const BODY: Record<"en" | "ko", ReactNode> = {
  en: (
    <>
      <p>
        When a maker finds a security problem in their MCP server, they can publish an advisory in their own GitHub repository. Many scanners do not
        read every repository. They read shared lists such as the {a(LIST_DOCS, "GitHub Advisory Database")} and {a("https://osv.dev", "OSV")}. We checked how
        many of the makers&apos; advisories reach those lists.
      </p>
      <p>
        <strong>From August to November, makers published 939. On December 30, 29 of them (3%) were on the public list.</strong> From February to July it
        was 372 of 405 (92%).
      </p>

      <h2>Published and on the public list</h2>
      <Bars heads={["2026", "Published", "On the list"]} labels={["February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]} rows={MONTHS} />
      <p>
        The newest ones may still arrive. But the 261 from August and September have been public for three months or more, and 11 of them are listed.
      </p>

      <h2>The difference is a CVE number</h2>
      <p>A CVE number is the worldwide number of a security problem. On GitHub, a maker has to ask for one separately.</p>
      <Bars heads={["August to November", "Published", "On the list"]} labels={["With a CVE", "Without a CVE"]} rows={CVE} />
      <p>
        From February to July, 87% of the advisories had a CVE number. From August to November, 5% did. We do not know why that changed. Our numbers show
        that the two go together, not that one causes the other.
      </p>

      <h2>What this means for scanners</h2>
      <ul>
        <li>581 of the 939 are about npm packages we could ask npm&apos;s own audit service about. It knew 15.</li>
        <li>Dependabot {a(LIST_DOCS, "sends no alerts")} for advisories GitHub has not reviewed.</li>
        <li>So &quot;no known vulnerabilities&quot; can also mean that the maker published one and the list does not have it.</li>
      </ul>

      <h2>Most are already fixed</h2>
      <p>For 924 of the 939, the maker names a version that fixes the problem. Updating is enough, once you know that you have to.</p>

      <h2>What to do</h2>
      <ul>
        <li><strong>If you make an MCP server:</strong> ask for a CVE number when you publish an advisory. You can {a(REPO_DOCS, "request it from GitHub")}.</li>
        <li><strong>If you use MCP servers:</strong> {to("/check", "check your setup")}. DuoM also reads the makers&apos; own pages. {to("/fixed", "This page")} lists what they fixed in the last 30 days.</li>
      </ul>

      <h2>How we checked</h2>
      <ul>
        <li>Makers&apos; advisories: every published advisory for an npm or PyPI package in 351 GitHub repositories of MCP servers listed on DuoM, read through GitHub&apos;s API on December 30, 2026. These are the repositories where we know of at least one. There may be more.</li>
        <li>On the public list: OSV has it under its GitHub number, its CVE number or another number that names it. OSV {a(OSV_DOCS, "takes in")} the GitHub Advisory Database.</li>
        <li>Second check: we took 91 of the missing ones and asked GitHub&apos;s own list. It had none of them.</li>
        <li>GitHub did not stop reviewing. Since the end of July its list gained 2,342 npm and PyPI advisories that began on a maker&apos;s page, from all kinds of projects. It {a("https://github.blog/security/supply-chain-security/inside-the-advisory-database-and-what-happens-when-vulnerability-volume-breaks-records/", "wrote in June")} that more arrives than it can review and that a part takes several weeks. We cannot tell how much of the gap comes from that.</li>
        <li>Time to arrive: for advisories from February to April, half were listed within about two days. For June it was 64 days and for July 74, counting only the ones that arrived. GitHub&apos;s documentation says it reviews every published advisory and that this {a(REPO_DOCS, "can take up to 72 hours")}.</li>
        <li>A few repositories publish many advisories: the largest has 35 of the 373 in November.</li>
        <li>We name no projects here. Makers who publish an advisory did the right thing.</li>
      </ul>
      <p className="pt-4">
        DuoM makes a scanner that reads these pages, so we gain from this result. Questions or corrections: studio.mcp.duom@gmail.com. Another study:{" "}
        {to("/research/mcp-server-code", "What can MCP server code do on your computer?")}
      </p>
    </>
  ),
  ko: (
    <>
      <p>
        MCP 서버에서 보안 문제가 나오면, 만든 곳은 자기 GitHub 저장소에 알릴 수 있어요. 많은 검사 도구는 저장소를 하나하나 읽지 않고 공개 목록을 읽어요. 대표적인
        목록이 {a(LIST_DOCS, "GitHub 권고 데이터베이스")}와 {a("https://osv.dev", "OSV")}예요. 만든 곳이 알린 문제가 이 목록에 얼마나 올라오는지 확인했어요.
      </p>
      <p>
        <strong>8월부터 11월까지 만든 곳이 알린 문제는 939건이에요. 12월 30일에 공개 목록에 있던 건 29건(3%)이에요.</strong> 2월부터 7월까지는 405건 중
        372건(92%)이 있었어요.
      </p>

      <h2>알린 문제와 공개 목록에 있는 문제</h2>
      <Bars heads={["2026년", "알린 문제", "목록에 있음"]} labels={["2월", "3월", "4월", "5월", "6월", "7월", "8월", "9월", "10월", "11월", "12월"]} rows={MONTHS} />
      <p>최근 문제는 나중에 올라올 수도 있어요. 하지만 8월과 9월에 알린 261건은 석 달이 지났는데도 11건만 있어요.</p>

      <h2>차이는 CVE 번호</h2>
      <p>CVE는 보안 문제에 붙는 세계 공통 번호예요. GitHub에서는 만든 곳이 따로 신청해야 해요.</p>
      <Bars heads={["8월~11월", "알린 문제", "목록에 있음"]} labels={["CVE 있음", "CVE 없음"]} rows={CVE} />
      <p>
        2월부터 7월까지는 87%에 CVE 번호가 있었고, 8월부터 11월까지는 5%에만 있어요. 왜 바뀌었는지는 몰라요. 두 가지가 함께 나타난다는 뜻이고, 번호가 없는
        것이 원인이라고 증명한 건 아니에요.
      </p>

      <h2>검사 도구에는 이런 뜻이에요</h2>
      <ul>
        <li>939건 중 581건은 npm 패키지의 문제라 npm의 검사 서비스에 직접 물어볼 수 있었어요. npm은 15건을 알고 있었어요.</li>
        <li>GitHub의 Dependabot은 GitHub가 검토하지 않은 문제는 {a(LIST_DOCS, "알려 주지 않아요")}.</li>
        <li>그래서 &quot;알려진 취약점 없음&quot;은, 만든 곳은 알렸는데 목록에 없다는 뜻일 수도 있어요.</li>
      </ul>

      <h2>대부분 이미 고쳐졌어요</h2>
      <p>939건 중 924건은 만든 곳이 고친 버전을 함께 적어 뒀어요. 업데이트만 하면 되는데, 그래야 한다는 걸 알기가 어려워요.</p>

      <h2>이렇게 해 보세요</h2>
      <ul>
        <li><strong>MCP 서버를 만든다면:</strong> 보안 문제를 알릴 때 CVE 번호도 신청하세요. {a(REPO_DOCS, "GitHub에 신청")}할 수 있어요.</li>
        <li><strong>MCP 서버를 쓴다면:</strong> {to("/ko/check", "내 설정을 검사")}해 보세요. DuoM은 만든 곳의 페이지도 읽어요. 최근 30일 동안 고친 문제는 {to("/ko/fixed", "이 페이지")}에 있어요.</li>
      </ul>

      <h2>확인한 방법</h2>
      <ul>
        <li>만든 곳이 알린 문제: DuoM에 있는 MCP 서버의 GitHub 저장소 351곳에서, npm·PyPI 패키지에 대해 공개한 보안 권고를 전부 읽었어요. 2026년 12월 30일에 GitHub API로 읽었어요. 351곳은 권고가 하나 이상 있다고 확인된 저장소라서, 실제로는 더 있을 수 있어요.</li>
        <li>목록에 있음: OSV에 GitHub 번호, CVE 번호, 또는 같은 문제를 가리키는 다른 번호로 있는 경우예요. OSV는 GitHub 권고 데이터베이스를 {a(OSV_DOCS, "가져다 써요")}.</li>
        <li>두 번째 확인: 없다고 나온 것 중 91건을 골라 GitHub의 목록에도 물어봤어요. 한 건도 없었어요.</li>
        <li>GitHub가 검토를 멈춘 건 아니에요. 7월 말부터 여러 프로젝트에서 만든 곳이 알린 npm·PyPI 문제 2,342건이 GitHub 목록에 올랐어요. 다만 GitHub는 {a("https://github.blog/security/supply-chain-security/inside-the-advisory-database-and-what-happens-when-vulnerability-volume-breaks-records/", "6월에 쓴 글")}에서 검토할 수 있는 양보다 더 많이 들어오고, 일부는 몇 주가 걸린다고 했어요. 이번 차이 중 얼마가 그 때문인지는 알 수 없어요.</li>
        <li>올라오는 데 걸린 시간: 2~4월에 알린 문제는 절반이 이틀쯤 안에 올랐어요. 올라온 것만 세면 6월은 64일, 7월은 74일이에요. GitHub 문서에는 공개된 권고를 모두 검토하고, {a(REPO_DOCS, "최대 72시간 걸릴 수 있다")}고 적혀 있어요.</li>
        <li>몇몇 저장소는 한 번에 많이 알려요. 11월 373건 중 가장 많은 곳이 35건이에요.</li>
        <li>프로젝트 이름은 적지 않았어요. 문제를 알린 건 잘한 일이에요.</li>
      </ul>
      <p className="pt-4">
        DuoM은 이 페이지들을 읽는 검사 도구를 만들어요. 그래서 이 결과가 DuoM에 유리하다는 점도 밝혀 둬요. 질문이나 정정: studio.mcp.duom@gmail.com. 다른 조사:{" "}
        {to("/ko/research/mcp-server-code", "MCP 서버 코드는 내 컴퓨터에서 무엇을 할 수 있을까?")}
      </p>
    </>
  ),
};

export default async function SecurityAdvisories() {
  const lang = await getLang();
  const l = lang === "ko" ? "ko" : "en";
  return (
    <Legal title={TITLE[l]} updated={l === "ko" ? "2026년 12월 30일" : "December 30, 2026"}>
      {BODY[l]}
    </Legal>
  );
}
