import Link from "next/link";
import type { ReactNode } from "react";
import { getLang } from "@/lib/i18n/server";
import { langAlternates } from "@/lib/i18n/config";
import { itemHref } from "@/lib/catalog-params";
import { OG_IMAGE } from "@/lib/site";
import { Legal } from "@/app/legal";

// A one-off study of the MCP Registry, numbers frozen on 2026-12-19 (first published 12-18; recounted after failed lookups turned out to be mirror gaps) (DuoM catalog + npm/PyPI lookups + OSV).
// Written in English and Korean; Japanese and Chinese show the English text (app/legal.tsx adds the note).
const PATH = "/research/mcp-registry-versions";
const TITLE = { en: "How current are MCP Registry entries?", ko: "MCP 레지스트리 항목은 얼마나 최신일까?" };
const DESC = {
  en: "We compared 28,891 MCP Registry entries with npm and PyPI: one in five installs an older version than the newest release, and nine install a version with known vulnerabilities.",
  ko: "MCP 레지스트리 항목 28,891개를 npm, PyPI와 비교했어요. 다섯 개 중 하나는 최신 릴리스보다 옛 버전을 설치하고, 아홉 개는 알려진 취약점이 있는 버전을 설치해요.",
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
const server = (name: string, text: string, lang: "en" | "ko") => (
  <Link href={`${lang === "ko" ? "/ko" : ""}${itemHref(name, "mcp")}`} className="text-fg underline">
    {text}
  </Link>
);
const osv = (id: string) => a(`https://osv.dev/vulnerability/${id}`, id);

// wide: keeps its columns readable on phones and scrolls sideways instead (the article wraps tables in overflow-x-auto).
function Table({ head, rows, wide }: { head: string[]; rows: ReactNode[][]; wide?: boolean }) {
  return (
    <table className={wide ? "min-w-[720px] [&_td:nth-child(n+4)]:whitespace-nowrap [&_th]:whitespace-nowrap" : undefined}>
      <thead>
        <tr>{head.map((h) => <th key={h}>{h}</th>)}</tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>
        ))}
      </tbody>
    </table>
  );
}

// Entries whose listed version has a published advisory (OSV), checked daily by DuoM. "reported": the GitHub issue we opened.
const VULN: { name: string; title: string; pkg: string; ids: string[]; more?: number; level: "high" | "medium" | "low"; newer?: string; issue?: string }[] = [
  { name: "io.github.flytohub/flyto-core", title: "flyto-core", pkg: "flyto-core 2.12.6", ids: ["GHSA-2956-977x-2w3r"], more: 16, level: "high", newer: "2.41.0", issue: "https://github.com/flytohub/flyto-core/issues/155" },
  { name: "io.github.ConnorBritain/mssql", title: "mssql", pkg: "@connorbritain/mssql-mcp-server 0.4.5", ids: ["GHSA-2m9m-6cr5-9x25"], level: "high", newer: "0.7.0", issue: "https://github.com/ConnorBritain/mssql-mcp-server/issues/5" },
  { name: "io.github.ConnorBritain/mssql-reader", title: "mssql-reader", pkg: "@connorbritain/mssql-mcp-reader 0.3.1", ids: ["GHSA-2m9m-6cr5-9x25"], level: "high", newer: "0.6.1", issue: "https://github.com/ConnorBritain/mssql-mcp-server/issues/5" },
  { name: "io.github.ConnorBritain/mssql-writer", title: "mssql-writer", pkg: "@connorbritain/mssql-mcp-writer 0.3.1", ids: ["GHSA-2m9m-6cr5-9x25"], level: "high", newer: "0.6.0", issue: "https://github.com/ConnorBritain/mssql-mcp-server/issues/5" },
  { name: "io.github.justice8096/sagemath-mcp-server", title: "sagemath-mcp-server", pkg: "@justice8096/sagemath-mcp-server 1.0.1", ids: ["GHSA-2vq3-mpmf-9xgr"], level: "high", newer: "1.2.0", issue: "https://github.com/justice8096/sagemath-mcp-server/issues/27" },
  { name: "io.github.rog0x/git", title: "rog0x/git", pkg: "@rog0x/mcp-git-tools 1.0.1", ids: ["GHSA-jwc4-922r-f2rw"], level: "high" },
  { name: "io.github.rog0x/docker", title: "rog0x/docker", pkg: "@rog0x/mcp-docker-tools 1.0.1", ids: ["GHSA-fq6x-j3g6-xx83"], level: "high" },
  { name: "io.github.bx33661/wireshark-mcp", title: "wireshark-mcp", pkg: "wireshark-mcp 0.6.5", ids: ["GHSA-3r68-x3xc-rxpg", "PYSEC-2026-3426"], level: "medium", newer: "4.1.0", issue: "https://github.com/bx33661/Wireshark-MCP/issues/65" },
  { name: "io.github.neo4j-contrib/mcp-neo4j-cypher", title: "mcp-neo4j-cypher", pkg: "mcp-neo4j-cypher 0.5.1", ids: ["GHSA-x3cv-r3g3-fpg9", "PYSEC-2026-2626"], level: "low", newer: "0.6.0", issue: "https://github.com/neo4j-contrib/mcp-neo4j/issues/310" },
];

function vulnRows(lang: "en" | "ko") {
  const level = lang === "ko" ? { high: "높음", medium: "주의", low: "낮음" } : { high: "High", medium: "Medium", low: "Low" };
  const none = lang === "ko" ? "없음" : "None yet";
  const told = (u?: string) => (u ? a(u, lang === "ko" ? "알림" : "Reported") : lang === "ko" ? "아직" : "Not yet");
  return VULN.map((v) => [
    server(v.name, v.title, lang),
    <code key="p">{v.pkg}</code>,
    <span key="i">
      {v.ids.map((id, i) => (
        <span key={id}>
          {i > 0 && ", "}
          {osv(id)}
        </span>
      ))}
      {v.more ? ` +${v.more}` : ""}
    </span>,
    level[v.level],
    v.newer ?? none,
    told(v.issue),
  ]);
}

const BODY: Record<"en" | "ko", ReactNode> = {
  en: (
    <>
      <p>
        An MCP client that installs a server from the official MCP Registry gets the exact package version written in that server&apos;s registry entry.
        The entry only changes when the maker publishes it again, which is a separate step from publishing the package to npm or PyPI. We wanted to know how
        often the two drift apart, and whether that ever leaves people on a version with a known vulnerability.
      </p>

      <p>
        <strong>Correction, December 19:</strong> the first version of this page left out 2,567 entries whose lookups failed and said they were mostly packages
        that no longer exist. That was wrong: the failures came from a package mirror that did not have them yet, and every one of those packages exists on npm.
        We looked up all 28,891 entries again on npm and PyPI directly. The numbers below are the recount; the first version said 20.2% (npm 21.5%, PyPI 16.1%,
        top 1,000 15.8%, 344 a major version behind). The nine vulnerable entries did not change.
      </p>

      <h2>Summary</h2>
      <Table
        head={["What we looked at", "Result"]}
        rows={[
          ["Active registry entries with a fixed npm or PyPI version", "28,891"],
          ["Entries whose package we could look up", "28,891 (all)"],
          [<strong key="s">Entries that install an older version than the newest release</strong>, <strong key="n">5,503 (19.0%)</strong>],
          ["npm / PyPI", "19.8% / 16.5%"],
          ["Among the 1,000 most popular entries", "18.2%"],
          ["At least one major version behind", "351"],
          [<strong key="v">Entries that install a version with a published vulnerability</strong>, <strong key="m">9</strong>],
        ]}
      />
      <p>
        One entry in five is behind. Most of those are a patch or minor release behind, often only days old, and an older version is not unsafe by itself.
        The nine below are different: the version the registry hands out has a published security advisory, and for seven of them a newer release exists.
      </p>

      <h2>Entries that install a vulnerable version</h2>
      <Table head={["Server", "Version the registry installs", "Advisories (OSV)", "Severity", "Newer release", "Maker told"]} rows={vulnRows("en")} wide />
      <p>
        Severity is the advisory&apos;s published rating; where an entry has several advisories, the worst one counts. Advisories are looked up in{" "}
        {a("https://osv.dev", "OSV")} for every entry once a day, so this table changes as makers republish.
      </p>

      <h2>What happened when makers were told</h2>
      <p>
        Between December 12 and 17 we opened 20 GitHub issues about registry entries that were out of date, each with the exact entry, the newer package version and
        the command that republishes it. Three makers updated their entries within four days, including {a("https://github.com/es617/obsidian-sync-mcp/issues/85", "obsidian-sync-mcp")}, whose entry had pointed to a version with a known vulnerability.
        As of December 18 most of the others have not answered yet; the repositories are busy and the issues are recent.
      </p>

      <h2>Forgotten or on purpose?</h2>
      <p>
        We looked closer at the 351 entries that are at least one major version behind, to see whether makers keep them back on purpose. For 168 of them, the
        repository&apos;s own <code>server.json</code> already names the new version: the file was updated, and the publish step never ran. For 180, the entry has
        not been published again since the new major version came out (a median of 147 days ago). Only one was published again after the new major and kept the
        old version, and that new version was a date-based number, not a real major release. 278 of the 351 repositories had commits after their last registry
        publish, so the makers are mostly still there; the registry is the step that gets forgotten. The 180 may include a few kept back on purpose, which the
        registry data cannot tell apart.
      </p>

      <h2>How we checked</h2>
      <ul>
        <li>Entries: every active MCP server in the official registry, as synced by DuoM on December 19, 2026, that names an npm or PyPI package with a fixed version. For servers with several packages, the first one.</li>
        <li>Newest release: the <code>latest</code> tag on npm and the latest release on PyPI. Pre-releases are ignored. Every package was looked up on npm and PyPI directly, and every lookup succeeded.</li>
        <li>Vulnerabilities: OSV, queried for the exact version in the entry. A version can be affected and still safe in a given setup; the advisory says which use is affected.</li>
      </ul>

      <h2>What to do</h2>
      <p>
        <strong>If you maintain an MCP server:</strong> publish the registry entry in the same release job as the package. Publishing from GitHub Actions needs
        no stored secret ({a("https://github.com/modelcontextprotocol/registry/blob/main/docs/modelcontextprotocol-io/github-actions.mdx", "registry docs")}).
      </p>
      <p>
        <strong>If you use MCP servers:</strong> paste your MCP config into {" "}
        <Link href="/check" className="text-fg underline">DuoM Check</Link> to see which of your pinned versions have known vulnerabilities. Nothing is
        stored. Each server page on DuoM shows the same check, updated daily.
      </p>
      <p>
        Questions or corrections: studio.mcp.duom@gmail.com. Another study:{" "}
        <Link href="/research/mcp-server-code" className="text-fg underline">What can MCP server code do on your computer?</Link>
      </p>
    </>
  ),
  ko: (
    <>
      <p>
        MCP 클라이언트가 공식 MCP 레지스트리에서 서버를 설치하면, 그 서버의 레지스트리 항목에 적힌 패키지 버전을 그대로 받아요. 이 항목은 제작자가 다시
        올려야만 바뀌고, npm이나 PyPI에 패키지를 올리는 것과는 따로 해야 해요. 둘이 얼마나 자주 어긋나는지, 그래서 알려진 취약점이 있는 버전을 받게 되는
        경우가 있는지 알아봤어요.
      </p>

      <p>
        <strong>12월 19일 정정:</strong> 이 페이지의 첫 버전은 조회에 실패한 2,567개를 빼고 계산했고, 대부분 더 이상 없는 패키지라고 적었어요. 이건
        틀렸어요. 실패는 아직 그 패키지를 받아 두지 않은 미러 때문이었고, 해당 패키지는 모두 npm에 있어요. 항목 28,891개 전부를 npm과 PyPI에서 직접 다시
        조회했고, 아래 숫자는 다시 센 결과예요. 첫 버전의 숫자는 20.2%(npm 21.5%, PyPI 16.1%, 인기 상위 1,000개 15.8%, 주 버전이 뒤처진 항목 344개)였어요.
        취약한 버전 아홉 개는 바뀌지 않았어요.
      </p>

      <h2>요약</h2>
      <Table
        head={["살펴본 것", "결과"]}
        rows={[
          ["npm, PyPI 버전이 고정된 활성 레지스트리 항목", "28,891개"],
          ["패키지를 조회할 수 있었던 항목", "28,891개 (전부)"],
          [<strong key="s">최신 릴리스보다 옛 버전을 설치하는 항목</strong>, <strong key="n">5,503개 (19.0%)</strong>],
          ["npm / PyPI", "19.8% / 16.5%"],
          ["인기 상위 1,000개 중", "18.2%"],
          ["주 버전이 하나 이상 뒤처진 항목", "351개"],
          [<strong key="v">알려진 취약점이 있는 버전을 설치하는 항목</strong>, <strong key="m">9개</strong>],
        ]}
      />
      <p>
        다섯 개 중 하나가 뒤처져 있어요. 대부분은 며칠 전에 나온 작은 업데이트 하나 차이이고, 옛 버전이라고 해서 그 자체로 위험한 건 아니에요. 아래 아홉
        개는 달라요. 레지스트리가 내주는 버전에 공개된 보안 권고가 있고, 그중 일곱 개는 이미 새 릴리스가 나와 있어요.
      </p>

      <h2>취약한 버전을 설치하는 항목</h2>
      <Table head={["서버", "레지스트리가 설치하는 버전", "보안 권고 (OSV)", "심각도", "새 릴리스", "제작자에게"]} rows={vulnRows("ko")} wide />
      <p>
        심각도는 보안 권고에 공개된 등급이고, 권고가 여러 개면 가장 심한 것을 따라요. 모든 항목을 하루에 한 번 {a("https://osv.dev", "OSV")}에서
        조회하기 때문에, 제작자가 다시 올리면 이 표도 바뀌어요.
      </p>

      <h2>제작자에게 알렸더니</h2>
      <p>
        12월 12일부터 17일까지 오래된 레지스트리 항목에 대해 GitHub 이슈 20개를 열었어요. 이슈마다 해당 항목, 새 패키지 버전, 다시 올리는 명령을
        적었어요. 세 제작자가 나흘 안에 항목을 고쳤고, 그중 {a("https://github.com/es617/obsidian-sync-mcp/issues/85", "obsidian-sync-mcp")}는 알려진
        취약점이 있는 버전을 가리키고 있었어요. 12월 18일 기준으로 나머지는 대부분 아직 답이 없어요. 저장소가 바쁘고 이슈도 최근에 열었기 때문이에요.
      </p>

      <h2>깜빡했을까, 일부러일까?</h2>
      <p>
        주 버전이 하나 이상 뒤처진 351개를 더 들여다봤어요. 제작자가 일부러 옛 버전에 두는 건지 알고 싶었어요. 168개는 저장소의 <code>server.json</code>에
        이미 새 버전이 적혀 있어요. 파일은 고쳤는데 레지스트리에 올리는 단계만 하지 않은 거예요. 180개는 새 주 버전이 나온 뒤로 항목을 한 번도 다시 올리지
        않았어요(새 버전이 나온 지 중간값 147일). 새 주 버전이 나온 뒤 다시 올리면서도 옛 버전을 유지한 건 하나뿐이었고, 그마저도 새 버전이 날짜형 번호라
        진짜 주 버전 차이가 아니었어요. 351곳 중 278곳은 레지스트리에 마지막으로 올린 뒤에도 저장소에 커밋이 있었어요. 제작자는 대부분 그대로 있고,
        잊히는 건 레지스트리에 올리는 단계예요. 180개 중에는 일부러 둔 경우가 조금 섞여 있을 수 있고, 레지스트리 정보만으로는 구분할 수 없어요.
      </p>

      <h2>확인한 방법</h2>
      <ul>
        <li>항목: 2026년 12월 19일 DuoM이 동기화한 공식 레지스트리의 활성 MCP 서버 중, 버전이 고정된 npm 또는 PyPI 패키지가 있는 것. 패키지가 여러 개면 첫 번째.</li>
        <li>최신 릴리스: npm의 <code>latest</code> 태그와 PyPI의 최신 릴리스. 사전 릴리스는 뺐어요. 모든 패키지를 npm과 PyPI에서 직접 조회했고, 실패한 조회는 없어요.</li>
        <li>취약점: 항목에 적힌 정확한 버전을 OSV에 물어봤어요. 영향을 받는 버전이어도 쓰는 방식에 따라 안전할 수 있고, 어떤 사용이 해당되는지는 권고에 적혀 있어요.</li>
      </ul>

      <h2>할 수 있는 일</h2>
      <p>
        <strong>MCP 서버를 만든다면:</strong> 패키지를 올리는 릴리스 작업에서 레지스트리 항목도 함께 올리세요. GitHub Actions에서 올리면 비밀 값을 따로
        저장할 필요가 없어요 ({a("https://github.com/modelcontextprotocol/registry/blob/main/docs/modelcontextprotocol-io/github-actions.mdx", "레지스트리 문서")}).
      </p>
      <p>
        <strong>MCP 서버를 쓴다면:</strong> MCP 설정을 <Link href="/ko/check" className="text-fg underline">DuoM 검사</Link>에 붙여 넣으면 고정해 둔 버전
        중 알려진 취약점이 있는 것을 알려 줘요. 아무것도 저장하지 않아요. DuoM의 각 서버 페이지에도 같은 검사가 매일 반영돼요.
      </p>
      <p>
        질문이나 정정: studio.mcp.duom@gmail.com. 다른 조사:{" "}
        <Link href="/ko/research/mcp-server-code" className="text-fg underline">MCP 서버 코드는 내 컴퓨터에서 무엇을 할 수 있을까?</Link>
      </p>
    </>
  ),
};

export default async function RegistryVersions() {
  const lang = await getLang();
  const l = lang === "ko" ? "ko" : "en";
  return (
    <Legal title={TITLE[l]} updated={l === "ko" ? "2026년 12월 19일" : "December 19, 2026"}>
      {BODY[l]}
    </Legal>
  );
}
