import { cacheLife } from "next/cache";
import Link from "next/link";
import type { ReactNode } from "react";
import { getLang } from "@/lib/i18n/server";
import { versionsOf } from "@/lib/compare";
import { langAlternates } from "@/lib/i18n/config";
import { OG_IMAGE } from "@/lib/site";
import { Legal } from "@/app/legal";
import { type Listed, VersionPicker, type Words } from "./picker";

// A one-off count over the advisories of modelcontextprotocol/servers, numbers frozen on 2027-01-02.
// Only the version picker asks anew: the versions from npm and PyPI, and DuoM's check for the one chosen.
// Written in English and Korean; Japanese and Chinese show the English text (app/legal.tsx adds the note).
const PATH = "/research/official-mcp-servers";
const TITLE = { en: "69 security problems in the official MCP servers are missing from the public lists", ko: "공식 MCP 서버의 보안 문제 69건이 공개 목록에 없어요" };
const DESC = {
  en: "Filesystem, Git, Fetch, Memory and Everything: the fixed versions are out, but npm audit and OSV know none of these problems. The version you need, and a trap in the version numbers.",
  ko: "Filesystem, Git, Fetch, Memory, Everything: 고친 버전은 나왔는데 npm audit과 OSV는 이 문제를 하나도 몰라요. 어떤 버전으로 바꿔야 하는지 정리했어요.",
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
const ADVISORIES = "https://github.com/modelcontextprotocol/servers/security/advisories";
const REPORT = "https://github.com/github/advisory-database/issues/13778";
const GIT_MODEL = "https://github.com/modelcontextprotocol/servers/blob/main/src/git/README.md#security-model";

// Server, problems published since 2026-10-25, first version without any of them, share of last week's downloads
// that were a version with a problem already public when the week began.
const SERVERS: [string, number, string, number][] = [
  ["filesystem", 13, "2.5.0", 78],
  ["everything", 3, "2.4.1", 86],
  ["git", 38, "2027.1.1", 50],
  ["memory", 3, "2.2.3", 42],
  ["fetch", 12, "2027.1.1", 19],
];

const PICK = [
  { type: "npm", id: "@modelcontextprotocol/server-filesystem", label: "filesystem", title: "Filesystem" },
  { type: "pypi", id: "mcp-server-git", label: "git", title: "Git" },
  { type: "pypi", id: "mcp-server-fetch", label: "fetch", title: "Fetch" },
  { type: "npm", id: "@modelcontextprotocol/server-memory", label: "memory", title: "Memory" },
  { type: "npm", id: "@modelcontextprotocol/server-everything", label: "everything", title: "Everything" },
] as const;
const WORDS: Record<"en" | "ko", Words & { git: string }> = {
  en: {
    server: "Server",
    version: "Version",
    choose: "Choose your version",
    none: "No version in my config",
    busy: "Checking…",
    found: "Published problems: {n}",
    some: "This version has published problems",
    clear: "No published problems",
    change: "Change to {v}",
    table: "The version to change to is in the table below.",
    newest: "Without a version, your AI tool normally starts the newest one, {v}.",
    failed: "DuoM could not check this version just now.",
    again: "Try again",
    git: "In any version, use it only on repositories you trust.",
  },
  ko: {
    server: "서버",
    version: "버전",
    choose: "쓰는 버전 고르기",
    none: "설정에 버전이 없어요",
    busy: "확인하고 있어요…",
    found: "공개된 문제가 {n}건 있어요",
    some: "이 버전에 공개된 문제가 있어요",
    clear: "공개된 문제가 없어요",
    change: "{v} 버전으로 바꾸세요",
    table: "바꿀 버전은 아래 표에 있어요.",
    newest: "버전을 안 적으면 보통 가장 새 버전({v})으로 시작해요.",
    failed: "지금은 이 버전을 확인하지 못했어요.",
    again: "다시 확인하기",
    git: "어떤 버전이든 믿을 수 있는 저장소에서만 쓰세요.",
  },
};

async function listed(): Promise<Listed[]> {
  "use cache";
  const all = await Promise.all(
    PICK.map(async ({ type, id, label, title }): Promise<Listed[]> => {
      const v = await versionsOf(type, id);
      return v ? [{ key: `${type}:${id}`, label, title, latest: v.latest, versions: v.list }] : [];
    }),
  );
  // npm or PyPI did not answer: that server is missing here, so ask again soon.
  if (all.every((x) => x.length)) cacheLife("hours");
  else cacheLife("minutes");
  return all.flat();
}

async function MyVersion({ lang }: { lang: "en" | "ko" }) {
  const { git, ...words } = WORDS[lang];
  const servers = (await listed()).map((s) => (s.label === "git" ? { ...s, note: git } : s));
  return servers.length > 0 && <VersionPicker servers={servers} words={words} />;
}

function Versions({ heads }: { heads: [string, string, string, string] }) {
  const row = "grid grid-cols-[1fr_3.5rem_4.5rem_4.5rem] items-baseline gap-x-3 sm:grid-cols-[1fr_6rem_8rem_9rem]";
  return (
    <div role="table" className="py-2 text-[14px]">
      <div role="row" className={`${row} pb-2 text-[12px] leading-4 text-muted`}>
        {heads.map((h, i) => (
          <span key={h} role="columnheader" className={i === 0 ? "" : i === 2 ? "text-right text-fg" : "text-right"}>{h}</span>
        ))}
      </div>
      {SERVERS.map(([name, count, version, share]) => (
        <div key={name} role="row" className={`${row} border-t border-line py-2`}>
          <span role="rowheader">{name}</span>
          <span role="cell" className="text-right tabular-nums text-muted">{count}</span>
          <span role="cell" className="text-right font-semibold tabular-nums">{version}</span>
          <span role="cell" className="text-right tabular-nums text-muted">{share}%</span>
        </div>
      ))}
    </div>
  );
}

const BODY: Record<"en" | "ko", ReactNode> = {
  en: (
    <>
      <p>
        The {a("https://github.com/modelcontextprotocol/servers", "official reference servers")} of the Model Context Protocol are among the most used MCP servers.
        From October 25 to January 1 their maintainers {a(ADVISORIES, "published 69 security advisories")} for five of them, and released fixed versions.
      </p>
      <p>
        <strong>On January 2, none of the 69 was in the GitHub Advisory Database or on OSV.</strong> Those are the lists that npm audit, pip-audit and Dependabot
        read, so they do not report these problems.
      </p>

      <h2>Which version do you use?</h2>
      <MyVersion lang="en" />

      <h2>The version you need</h2>
      <Versions heads={["Server", "Problems", "Use at least", "Affected downloads"]} />
      <p>
        Affected downloads: the share of last week&apos;s downloads that were a version with a problem already published. For the filesystem server that is 919,184 of
        1,171,408. A download is not a person: build machines and robots count too.
      </p>
      <p>For your other servers: {to("/check", "check your whole setup")}. It takes your config or an install command, without an account.</p>

      <h2>2026.8.31 looks newer than 3.0.0. It is older.</h2>
      <p>
        The filesystem server used dates as version numbers until August, then started again at 1.0.0. The most downloaded version last week was still 2026.8.31, and it has 7
        published problems. A tool that compares the numbers takes it for the newest.
      </p>
      <p>
        We tried it: with <code>^2026.7.10</code> in package.json, <code>npm update</code> installs 2026.8.31 and stops there. You have to write the new version yourself. The
        everything and memory servers changed their numbers in the same way.
      </p>

      <h2>How bad is it?</h2>
      <ul>
        <li><strong>Filesystem:</strong> 1 high, 7 medium, 5 low. Most are ways around the folder limit that need a special link or file name in place first.</li>
        <li><strong>Git:</strong> 5 critical, 18 high. Most need you to open a repository that somebody prepared. In December the maintainers {a(GIT_MODEL, "took that protection out again")}: the server now trusts a repository like Git itself does, and runs the programs its settings name. So update, and still use it only on repositories you trust.</li>
        <li><strong>Fetch, memory, everything:</strong> medium and low.</li>
      </ul>

      <h2>What to do</h2>
      <ul>
        <li><strong>No version in your config</strong> (<code>npx -y @modelcontextprotocol/server-filesystem</code> or <code>uvx mcp-server-git</code>): restart your AI tool. It normally starts the newest version.</li>
        <li><strong>A version in your config:</strong> change it to the one in the table or a newer one. If it starts with 2025 or 2026 and the package is from npm, it is an old one.</li>
      </ul>

      <h2>How we checked</h2>
      <ul>
        <li>The 69 advisories: read from the repository through GitHub&apos;s API on January 2, 2027. {a(REPORT, "arvello1 reported the gap to GitHub")} the day before. We counted again and got the same 69.</li>
        <li>The lists: we asked OSV for all 69 and GitHub&apos;s list for 10 of them. None was there. npm&apos;s audit service knew none for the 13 versions of the three npm packages that we asked about. For some versions it warns about a part inside, which is another problem.</li>
        <li>Downloads: npm&apos;s counts per version for the last 7 days, and PyPI&apos;s for December 26 to January 1. We counted only problems published by December 25, and only versions the advisory names.</li>
        <li>Most of these problems were found and fixed by the maintainers and the people who report to them. Publishing them was the right thing to do.</li>
      </ul>
      <p className="pt-4">
        DuoM makes a scanner that reads the makers&apos; own pages, so we gain from this result. Questions or corrections: studio.mcp.duom@gmail.com. Another study:{" "}
        {to("/research/mcp-security-advisories", "Most new MCP security advisories are missing from the public list")}
      </p>
    </>
  ),
  ko: (
    <>
      <p>
        MCP를 만든 곳이 직접 내는 {a("https://github.com/modelcontextprotocol/servers", "공식 서버")}는 가장 많이 쓰이는 MCP 서버에 들어가요. 만든 곳은 10월 25일부터 1월 1일까지 서버 5개의{" "}
        {a(ADVISORIES, "보안 문제 69건을 알렸고")}, 고친 버전도 내놨어요.
      </p>
      <p>
        <strong>1월 2일에 확인해 보니, 69건 모두 GitHub 권고 데이터베이스와 OSV에 없었어요.</strong> npm audit, pip-audit, Dependabot이 읽는 목록이라서, 이 도구들은 이 문제를 알려 주지 않아요.
      </p>

      <h2>어떤 버전을 쓰세요?</h2>
      <MyVersion lang="ko" />

      <h2>이 버전부터 쓰세요</h2>
      <Versions heads={["서버", "문제", "이 버전부터", "문제 있는 내려받기"]} />
      <p>
        문제 있는 내려받기: 지난주에 내려받은 것 중, 이미 문제가 공개된 버전의 비율이에요. filesystem은 1,171,408번 중 919,184번이에요. 내려받기가 사람 수는 아니에요.
        빌드용 컴퓨터와 로봇도 들어 있어요.
      </p>
      <p>다른 서버도 쓴다면 {to("/ko/check", "내 설정을 통째로 검사해 보세요")}. 설정 파일이나 설치 명령을 넣으면 되고, 가입은 필요 없어요.</p>

      <h2>2026.8.31은 3.0.0보다 새것 같지만 옛날 버전이에요</h2>
      <p>
        filesystem 서버는 8월까지 날짜를 버전 번호로 쓰다가 1.0.0부터 다시 시작했어요. 지난주에 가장 많이 내려받은 버전은 아직도 2026.8.31이고, 공개된 문제가 7건 있어요. 숫자를
        비교하는 도구는 이걸 가장 새 버전으로 알아요.
      </p>
      <p>
        직접 해 봤어요. package.json에 <code>^2026.7.10</code>이 있으면, <code>npm update</code>는 2026.8.31을 설치하고 거기서 멈춰요. 새 버전 번호를 직접 적어야 해요. everything과 memory 서버도 번호가 같은
        방식으로 바뀌었어요.
      </p>

      <h2>얼마나 위험한가요?</h2>
      <ul>
        <li><strong>Filesystem:</strong> 높음 1건, 보통 7건, 낮음 5건. 대부분 정해 둔 폴더 밖으로 나가는 방법인데, 특별한 링크나 파일 이름이 먼저 있어야 해요.</li>
        <li><strong>Git:</strong> 심각 5건, 높음 18건. 대부분 누군가 꾸며 둔 저장소를 열어야 생겨요. 그런데 만든 곳은 12월에 {a(GIT_MODEL, "이 방어를 다시 뺐어요")}. 지금은 Git처럼 저장소를 믿고, 저장소 설정에 적힌 프로그램을 실행해요. 그러니 업데이트를 하고, 믿을 수 있는 저장소에서만 쓰세요.</li>
        <li><strong>Fetch, Memory, Everything:</strong> 보통과 낮음만 있어요.</li>
      </ul>

      <h2>이렇게 하세요</h2>
      <ul>
        <li><strong>설정에 버전이 없다면</strong> (<code>npx -y @modelcontextprotocol/server-filesystem</code>, <code>uvx mcp-server-git</code>): AI 도구를 껐다 켜세요. 보통 가장 새 버전으로 시작해요.</li>
        <li><strong>설정에 버전이 있다면:</strong> 위 표의 버전이나 더 새 버전으로 바꾸세요. npm 패키지인데 번호가 2025나 2026으로 시작하면 옛날 버전이에요.</li>
      </ul>

      <h2>확인한 방법</h2>
      <ul>
        <li>69건: 2027년 1월 2일에 GitHub API로 저장소에서 읽었어요. 하루 전에 {a(REPORT, "arvello1이 GitHub에 먼저 알렸고")}, 다시 세어 보니 똑같이 69건이었어요.</li>
        <li>공개 목록: OSV에는 69건을 모두, GitHub 목록에는 10건을 물어봤어요. 하나도 없었어요. npm의 검사 서비스는 npm 패키지 3개의 버전 13개를 물어봤을 때 하나도 몰랐어요. 몇몇 버전에서는 안에 든 부품을 경고하는데, 그건 다른 문제예요.</li>
        <li>내려받기: npm은 최근 7일, PyPI는 12월 26일부터 1월 1일까지의 버전별 숫자예요. 12월 25일까지 공개된 문제와, 권고에 적힌 버전만 셌어요.</li>
        <li>문제를 찾아 고치고 공개한 건 만든 곳이 잘한 일이에요.</li>
      </ul>
      <p className="pt-4">
        DuoM은 만든 곳의 페이지를 읽는 검사 도구를 만들어요. 그래서 이 결과가 DuoM에 유리하다는 점도 밝혀 둬요. 질문이나 정정: studio.mcp.duom@gmail.com. 다른 조사:{" "}
        {to("/ko/research/mcp-security-advisories", "새 MCP 보안 문제, 대부분 공개 목록에 없어요")}
      </p>
    </>
  ),
};

export default async function OfficialServers() {
  const lang = await getLang();
  const l = lang === "ko" ? "ko" : "en";
  return (
    <Legal title={TITLE[l]} updated={l === "ko" ? "2027년 1월 2일" : "January 2, 2027"}>
      {BODY[l]}
    </Legal>
  );
}
