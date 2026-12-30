import Link from "next/link";
import type { ReactNode } from "react";
import { getLang } from "@/lib/i18n/server";
import { langAlternates } from "@/lib/i18n/config";
import { OG_IMAGE } from "@/lib/site";
import { Legal } from "@/app/legal";

// A one-off count over DuoM's saved package readings (lib/reading.ts), numbers frozen on 2026-12-23.
// Written in English and Korean; Japanese and Chinese show the English text (app/legal.tsx adds the note).
const PATH = "/research/mcp-server-code";
const TITLE = { en: "What can MCP server code do on your computer?", ko: "MCP 서버 코드는 내 컴퓨터에서 무엇을 할 수 있을까?" };
const DESC = {
  en: "We read the code of 27,936 npm and PyPI packages from the MCP Registry without running them. Taking one per maker, 35% run other programs and 32% delete files.",
  ko: "MCP 레지스트리의 npm·PyPI 패키지 27,936개를 실행하지 않고 읽어 봤어요. 제작자마다 하나씩 보면 35%는 다른 프로그램을 실행하고, 32%는 파일을 지워요.",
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
const READER = "https://github.com/studodoum-sys/DuoM/blob/main/apps/web/lib/abilities.ts";

// Percent of packages: one per maker (the bar), and among the most popular.
const SHARES = [[75, 82], [49, 51], [35, 45], [32, 43], [10, 7]];

function Shares({ heads, labels }: { heads: [string, string]; labels: string[] }) {
  const row = "grid grid-cols-[1fr_4.5rem_4.5rem] items-baseline gap-x-3 sm:grid-cols-[11rem_1fr_4.5rem_4.5rem]";
  return (
    <div role="table" className="pb-2 pt-2 text-[14px]">
      <div role="row" className={`${row} pb-2 text-[12px] leading-4 text-muted`}>
        <span role="columnheader" className="sm:col-span-2" />
        {heads.map((h) => <span key={h} role="columnheader" className="text-right">{h}</span>)}
      </div>
      {labels.map((label, i) => (
        <div key={label} role="row" className={`${row} border-t border-line py-2.5`}>
          <span role="rowheader">{label}</span>
          <span aria-hidden className="order-last col-span-3 mt-1.5 h-1.5 self-center rounded-full bg-surface sm:order-none sm:col-span-1 sm:mt-0">
            <span className="block h-full rounded-full bg-fg" style={{ width: `${SHARES[i][0]}%` }} />
          </span>
          <span role="cell" className="text-right font-semibold tabular-nums">{SHARES[i][0]}%</span>
          <span role="cell" className="text-right tabular-nums text-muted">{SHARES[i][1]}%</span>
        </div>
      ))}
    </div>
  );
}

const BODY: Record<"en" | "ko", ReactNode> = {
  en: (
    <>
      <p>
        When you install an MCP server, code somebody else wrote runs on your computer with your permissions. To see what that code can do, we read 27,936 npm
        and PyPI packages from the official MCP Registry, without running them.
      </p>

      <h2>What the code can do</h2>
      <Shares heads={["One per maker", "Most popular"]} labels={["Connects to the network", "Writes files", "Runs other programs", "Deletes files", "None of the four"]} />
      <p className="pt-3">
        One account published 4,398 packages, so we took each maker&apos;s most popular package (14,394). &quot;Most popular&quot; is the top 1,000, of which
        917 could be read.
      </p>
      <p className="pt-3">Being able to do more is not a fault. A file server has to delete files, and removing its own temporary files counts here too.</p>

      <h2>Which programs it runs</h2>
      <p>
        5,053 of the 14,394 run other programs. The names written in the code are most often git (24%), commands that find or stop processes (13%), a shell
        (13%) and commands that open a browser or a file (12%). In 78% of them, some commands are only decided while the server runs. Reading the code
        cannot tell which.
      </p>

      <h2>Code that looks dangerous</h2>
      <ul>
        <li>4 of the 27,936 packages run a script right after downloading it, or unpack code and run it. We opened all four: three use the official installer of a well-known tool, and one had compressed its own program to make it smaller.</li>
        <li>24 packages, from 11 makers, contain obfuscated code.</li>
        <li>330 npm packages (1.5%) run a script while they are being installed.</li>
      </ul>

      <h2>Who can publish the next version</h2>
      <ul>
        <li>Taking one per maker again, 96% of the npm packages have a single account that can publish (69% among the most popular). On PyPI it is 98% (92% among the most popular). Whoever takes over that account can put anything in the next update.</li>
        <li>30% carry provenance, a signature that shows which source they were built from (47% among the most popular).</li>
      </ul>

      <h2>What to do</h2>
      <ul>
        <li>Pin a version instead of <code>@latest</code>.</li>
        <li>Before you update, {to("/compare", "compare the two versions")}.</li>
        <li>Give the server a token that can do only what it needs.</li>
      </ul>

      <h2>How we checked</h2>
      <ul>
        <li>Packages: 28,394, every npm and PyPI package with a fixed version in the official registry on December 19, 2026. We could read 27,936 (98%), in the version the registry or npm and PyPI listed between December 19 and 23.</li>
        <li>Most popular: the first 1,000 in DuoM&apos;s popularity order. 73 of the 83 we could not read had released a new version in those days.</li>
        <li>Maker: the first part of a server&apos;s registry name, such as <code>io.github.name</code>.</li>
        <li>Reading: a program parses the code and never runs it. {a(READER, "Its source is public")}, and every server page on DuoM shows the lines it found.</li>
        <li>Left out: remote servers, Docker images, tests, examples and the packages a server depends on.</li>
        <li>The code can do these things; that does not mean it always does. Addresses and commands decided while running are unknown.</li>
        <li>Check by hand: of 42 random findings, 40 matched the source and 2 were in compressed code we could not judge. A text search through 180 packages reported as not doing something found no miss.</li>
      </ul>
      <p className="pt-4">
        DuoM makes the tool used here. Questions or corrections: studio.mcp.duom@gmail.com. Another study: {to("/research/mcp-registry-versions", "How current are MCP Registry entries?")}{" "}
        {to("/research/mcp-security-advisories", "Most new MCP security advisories are missing from the public list")}
      </p>
    </>
  ),
  ko: (
    <>
      <p>
        MCP 서버를 설치하면 남이 만든 코드가 내 컴퓨터에서 내 권한으로 돌아가요. 그 코드가 무엇을 할 수 있는지, 공식 MCP 레지스트리에 있는 npm·PyPI 패키지
        27,936개를 실행하지 않고 읽어서 세어 봤어요.
      </p>

      <h2>코드가 할 수 있는 일</h2>
      <Shares heads={["제작자별 1개", "인기 상위"]} labels={["외부 주소에 접속", "파일 쓰기", "다른 프로그램 실행", "파일 지우기", "넷 다 하지 않음"]} />
      <p className="pt-3">
        한 계정이 4,398개를 올린 경우도 있어서, 제작자마다 가장 인기 있는 패키지 하나씩만 골랐어요(14,394개). 인기 상위는 1,000개 중 읽을 수 있었던
        917개예요.
      </p>
      <p className="pt-3">할 수 있는 일이 많다고 나쁜 건 아니에요. 파일을 다루는 서버는 파일을 지울 수 있어야 하고, 자기 임시 파일을 지우는 것도 여기에 들어가요.</p>

      <h2>실행하는 프로그램</h2>
      <p>
        14,394개 중 5,053개가 다른 프로그램을 실행해요. 코드에 이름이 적힌 것 중에는 git(24%), 프로세스를 찾거나 끄는 명령(13%), 셸(13%), 브라우저나 파일을
        여는 명령(12%)이 많아요. 78%에는 실행할 때 정해지는 명령도 있어요. 이건 코드만 읽어서는 무엇인지 알 수 없어요.
      </p>

      <h2>위험해 보이는 코드</h2>
      <ul>
        <li>27,936개 중 4개는 내려받은 스크립트를 바로 실행하거나, 코드를 풀어서 실행해요. 4개를 모두 직접 열어 보니 3개는 잘 알려진 도구의 공식 설치 스크립트였고, 1개는 용량을 줄이려고 압축한 자기 프로그램이었어요.</li>
        <li>난독화된 코드가 든 패키지는 24개이고, 제작자 11곳에서 나왔어요.</li>
        <li>npm 패키지 330개(1.5%)는 설치하는 동안 스크립트를 실행해요.</li>
      </ul>

      <h2>다음 버전을 올릴 수 있는 사람</h2>
      <ul>
        <li>제작자별로 하나씩 고른 npm 패키지의 96%는 배포할 수 있는 계정이 하나예요(인기 상위는 69%). PyPI는 98%예요(인기 상위는 92%). 그 계정이 뚫리면 다음 업데이트에 무엇이든 들어갈 수 있어요.</li>
        <li>어느 소스에서 빌드했는지 증명하는 서명(provenance)이 있는 건 30%예요(인기 상위는 47%).</li>
      </ul>

      <h2>이렇게 해 보세요</h2>
      <ul>
        <li><code>@latest</code> 대신 버전을 고정하세요.</li>
        <li>업데이트하기 전에 {to("/ko/compare", "두 버전을 비교")}해 보세요.</li>
        <li>서버에는 꼭 필요한 권한만 있는 토큰을 주세요.</li>
      </ul>

      <h2>확인한 방법</h2>
      <ul>
        <li>대상: 2026년 12월 19일 공식 레지스트리에서 버전이 고정된 npm·PyPI 패키지 28,394개 전부예요. 그중 27,936개(98%)를 읽었어요. 버전은 12월 19일부터 23일 사이에 레지스트리나 npm·PyPI에 있던 것이에요.</li>
        <li>인기 상위: DuoM 인기순으로 1,000개예요. 읽지 못한 83개 중 73개는 그사이 새 버전이 나온 패키지예요.</li>
        <li>제작자: <code>io.github.이름</code>처럼 레지스트리 이름의 앞부분으로 나눴어요.</li>
        <li>읽는 방식: 프로그램이 코드의 구조를 분석하고, 실행하지는 않아요. {a(READER, "분석 코드는 공개되어 있어요")}. 찾은 줄은 DuoM의 각 서버 페이지에서 볼 수 있어요.</li>
        <li>뺀 것: 원격 서버, Docker 이미지, 테스트와 예제, 서버가 가져다 쓰는 다른 패키지예요.</li>
        <li>할 수 있는 코드가 들어 있다는 뜻이고, 항상 그렇게 한다는 뜻은 아니에요. 실행할 때 정해지는 주소와 명령은 알 수 없어요.</li>
        <li>직접 확인: 무작위로 고른 42건 중 40건은 원본 코드와 맞았고, 2건은 압축된 코드라 판단하지 못했어요. 하지 않는다고 나온 패키지 180개는 글자 검색으로 다시 찾아봤고, 놓친 건 없었어요.</li>
      </ul>
      <p className="pt-4">
        이 조사에 쓴 도구는 DuoM이 만들어요. 질문이나 정정: studio.mcp.duom@gmail.com. 다른 조사: {to("/ko/research/mcp-registry-versions", "MCP 레지스트리 항목은 얼마나 최신일까?")}{" "}
        {to("/ko/research/mcp-security-advisories", "새 MCP 보안 문제, 대부분 공개 목록에 없어요")}
      </p>
    </>
  ),
};

export default async function ServerCode() {
  const lang = await getLang();
  const l = lang === "ko" ? "ko" : "en";
  return (
    <Legal title={TITLE[l]} updated={l === "ko" ? "2026년 12월 23일" : "December 23, 2026"}>
      {BODY[l]}
    </Legal>
  );
}
