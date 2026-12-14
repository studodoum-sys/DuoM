// Korean how-to guides at /ko/guides/<slug>. Static text: no database reads, so they cost almost nothing to serve.
// Claude Code facts checked against https://code.claude.com/docs/en/mcp on 2026-12-12; Cursor paths and the deeplink
// format come from lib/install-config.ts. The recommendation numbers are a snapshot of the catalog on that date.
import Link from "next/link";
import type { ReactNode } from "react";
import { itemHref } from "@/lib/catalog-params";
import { NPX, Block } from "../docs/parts";

export type Guide = { slug: string; title: string; description: string; updated: string; body: ReactNode };

const UPDATED = "2026년 12월 12일";
const to = (href: string, text: string) => (
  <Link href={href} className="text-fg underline">
    {text}
  </Link>
);
const server = (name: string, text: string) => to(`/ko${itemHref(name, "mcp")}`, text);

function Table({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  return (
    <table>
      <thead>
        <tr>
          {head.map((h) => (
            <th key={h}>{h}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i}>
            {r.map((c, j) => (
              <td key={j}>{c}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const claudeCode: Guide = {
  slug: "claude-code-mcp",
  title: "Claude Code에 MCP 서버 설치하는 법",
  description: "claude mcp add로 MCP 서버를 추가하고, 범위(local, project, user)를 고르고, 키를 넣고, 확인하고 지우는 방법을 정리했어요.",
  updated: UPDATED,
  body: (
    <>
      <p>
        MCP 서버는 Claude Code에 새 도구를 붙여 주는 작은 프로그램이에요. 브라우저를 조작하거나, 데이터베이스를 조회하거나, GitHub 이슈를 읽는 일을 Claude가 직접 할 수 있게
        돼요. 이 글은 Claude Code 공식 문서를 기준으로 썼어요.
      </p>

      <h2>내 컴퓨터에서 실행하는 서버 추가하기</h2>
      <p>
        npm이나 PyPI 패키지로 배포되는 서버는 내 컴퓨터에서 실행돼요. 형식은 <code>claude mcp add 이름 -- 실행할 명령</code>이에요. 예를 들어 Playwright(브라우저 조작)는
        이렇게 추가해요.
      </p>
      <Block>{"claude mcp add playwright -- npx -y @playwright/mcp"}</Block>
      <p>
        예시는 짧게 쓰려고 버전을 뺐어요. DuoM 서버 페이지의 명령은 DuoM이 확인한 버전을 붙여 줘요. <code>--</code>(대시 두 개)는 Claude Code의 옵션과 서버를 실행하는 명령을 나누는 표시예요. 이게 없으면 서버 명령에 붙은 옵션을 Claude Code가 자기 옵션으로 읽어요.
      </p>
      <p>
        Windows PowerShell은 <code>--</code>를 지우고 넘겨서 <code>unknown option &apos;-y&apos;</code> 오류가 나요. 따옴표로 감싸고, npx는 <code>cmd /c</code>로 실행하세요. DuoM 서버 페이지는 Windows에서 이 형태로 보여줘요.
      </p>
      <Block>{"claude mcp add playwright '--' cmd /c npx -y @playwright/mcp"}</Block>
      <h3>API 키가 필요한 서버</h3>
      <p>
        키는 <code>-e 이름=값</code>(긴 형식은 <code>--env</code>)으로 넣어요. 여러 개를 넣을 수 있어요.
      </p>
      <Block>{"claude mcp add brave-search -e BRAVE_API_KEY=내_키 -- npx -y @brave/brave-search-mcp-server"}</Block>
      <p>
        서버 이름은 <code>-e</code>보다 앞에 두세요. <code>-e</code>는 값을 여러 개 받기 때문에, 바로 뒤에 이름이 오면 Claude Code가 그 이름까지 키 값으로 읽고 명령을
        거부해요.
      </p>

      <h2>원격 서버 추가하기</h2>
      <p>회사가 직접 운영하는 서버는 URL만 있으면 돼요. 설치할 패키지가 없어요.</p>
      <Block>{"claude mcp add --transport http figma https://mcp.figma.com/mcp"}</Block>
      <p>
        토큰을 헤더로 보내야 하는 서버는 끝에 <code>--header &quot;Authorization: Bearer 토큰&quot;</code>을 붙여요. 로그인(OAuth)이 필요한 서버는 Claude Code 안에서{" "}
        <code>/mcp</code>를 열어 인증해요. <code>--transport sse</code>도 있지만 공식 문서에서 더 이상 권장하지 않아요. 서버가 HTTP를 지원하면 HTTP를 쓰세요.
      </p>

      <h2>범위 고르기: local, project, user</h2>
      <p>
        <code>-s</code>(또는 <code>--scope</code>)로 서버를 어디서 쓸지 정해요. 아무것도 안 쓰면 local이에요.
      </p>
      <Table
        head={["범위", "쓰는 곳", "저장 위치", "공유"]}
        rows={[
          ["local (기본)", "지금 프로젝트만", <code key="a">~/.claude.json</code>, "나만"],
          ["project", "지금 프로젝트만", <code key="b">.mcp.json</code>, "git으로 팀과 공유"],
          ["user", "내 모든 프로젝트", <code key="c">~/.claude.json</code>, "나만"],
        ]}
      />
      <Block>{"claude mcp add -s user playwright -- npx -y @playwright/mcp"}</Block>
      <p>
        project 범위의 <code>.mcp.json</code>은 git에 올라가요. 키를 그대로 적지 말고 <code>{"${BRAVE_API_KEY}"}</code>처럼 환경 변수로 적으세요. Claude Code가 실행할 때 값을
        채워요. 값이 없을 때 쓸 기본값은 <code>{"${이름:-기본값}"}</code>으로 적어요.
      </p>

      <h2>확인하고 지우기</h2>
      <Block>{"claude mcp list\nclaude mcp get playwright\nclaude mcp remove playwright"}</Block>
      <p>
        <code>claude mcp list</code>는 서버마다 상태를 보여 줘요. <code>✔ Connected</code>면 연결된 거고, <code>! Needs authentication</code>은 로그인이 필요하다는 뜻,{" "}
        <code>✘ Failed to connect</code>는 실행에 실패했다는 뜻이에요. Claude Code 안에서는 <code>/mcp</code>로 같은 상태를 보고 로그인할 수 있어요.
      </p>

      <h2>JSON으로 한 번에 추가하기</h2>
      <p>
        서버 설명서에 JSON 설정이 있으면 <code>claude mcp add-json</code>으로 그대로 넣을 수 있어요. <code>mcpServers</code> 안쪽의 서버 하나만 넣어요.
      </p>
      <Block>{`claude mcp add-json playwright '{"command":"npx","args":["-y","@playwright/mcp"]}'`}</Block>

      <h2>DuoM으로 설치하기</h2>
      <p>
        {to("/ko", "DuoM")}에서 서버를 찾으면 서버 페이지에 Claude Code용 명령이 이미 만들어져 있어요. 키 자리는 비워 두니 내 키만 채우면 돼요. 터미널에서 한 번에 설치하려면
        DuoM CLI를 써요. 설치 전에 위험 신호를 보여 주고, 나중에 되돌릴 수 있어요.
      </p>
      <Block>{`${NPX} add io.github.microsoft/playwright-mcp --client claude-code`}</Block>
      <p>
        설치하기 전에 무엇을 확인하면 좋은지는 {to("/ko/guides/mcp-security-checklist", "MCP 서버 설치 전에 확인할 보안 위험 5가지")}에 정리했어요.
      </p>
    </>
  ),
};

const cursor: Guide = {
  slug: "cursor-mcp",
  title: "Cursor에 MCP 서버 설정하는 법",
  description: "Cursor의 mcp.json 위치와 형식, 원클릭 설치, 키 넣는 법, 연결 확인까지 정리했어요.",
  updated: UPDATED,
  body: (
    <>
      <p>Cursor는 MCP 서버 목록을 JSON 파일 하나에 적어 둬요. 파일을 직접 고치거나, 서버 페이지의 원클릭 링크로 추가할 수 있어요.</p>

      <h2>설정 파일 위치</h2>
      <Table
        head={["범위", "파일", "쓰는 곳"]}
        rows={[
          ["전체", <code key="a">~/.cursor/mcp.json</code>, "모든 프로젝트 (Windows는 C:\\Users\\내이름\\.cursor\\mcp.json)"],
          ["프로젝트", <code key="b">.cursor/mcp.json</code>, "그 프로젝트 폴더에서만"],
        ]}
      />
      <p>파일이 없으면 새로 만들면 돼요.</p>

      <h2>파일 형식</h2>
      <p>
        <code>mcpServers</code> 안에 서버 이름별로 적어요. 내 컴퓨터에서 실행하는 서버는 <code>command</code>와 <code>args</code>를, 원격 서버는 <code>url</code>을 적어요.
      </p>
      <Block>{`{
  "mcpServers": {
    "playwright": {
      "command": "npx",
      "args": ["-y", "@playwright/mcp"]
    },
    "brave-search": {
      "command": "npx",
      "args": ["-y", "@brave/brave-search-mcp-server"],
      "env": { "BRAVE_API_KEY": "내_키" }
    },
    "figma": {
      "url": "https://mcp.figma.com/mcp"
    }
  }
}`}</Block>
      <p>
        키는 <code>env</code>에 넣어요. 프로젝트용 <code>.cursor/mcp.json</code>에 키를 적었다면 그 파일이 git에 올라가지 않게 <code>.gitignore</code>에 넣으세요. 키가
        필요한 서버는 전체용 <code>~/.cursor/mcp.json</code>에 두는 편이 안전해요.
      </p>

      <h2>원클릭 설치</h2>
      <p>
        {to("/ko", "DuoM")} 서버 페이지에서 Cursor 버튼을 누르면 <code>cursor://anysphere.cursor-deeplink/mcp/install</code>로 시작하는 링크가 열리고, Cursor가 설치할지 물어봐요.
        DuoM은 링크에 키를 넣지 않아요. 키가 필요한 서버는 설치한 뒤 <code>env</code>의 빈 값을 채우세요. Cursor가 업데이트되면서 링크가 안 열리는 경우를 대비해 서버
        페이지에는 복사할 JSON도 함께 있어요.
      </p>
      <p>터미널에서 설치하려면 DuoM CLI를 써요. 설치 전에 위험 신호를 보여 주고, 나중에 되돌릴 수 있어요.</p>
      <Block>{`${NPX} add io.github.microsoft/playwright-mcp --client cursor`}</Block>

      <h2>연결 확인</h2>
      <p>
        Cursor 설정을 열고 MCP 항목에서 서버가 켜져 있는지, 도구 목록이 보이는지 확인해요. 메뉴 이름은 Cursor 버전마다 조금씩 달라요. 서버가 빨간색이거나 도구가 0개면 대부분
        다음 중 하나예요.
      </p>
      <ul>
        <li>JSON 문법 오류: 쉼표가 빠졌거나 하나 더 있는 경우가 가장 많아요.</li>
        <li>Node.js가 없음: <code>npx</code>로 실행하는 서버는 Node.js가 깔려 있어야 해요. <code>uvx</code>로 실행하는 서버는 uv가 필요해요.</li>
        <li>키가 비어 있음: <code>env</code>의 값을 채웠는지 확인하세요.</li>
      </ul>
      <p>
        설치 전에 무엇을 확인하면 좋은지는 {to("/ko/guides/mcp-security-checklist", "MCP 서버 설치 전에 확인할 보안 위험 5가지")}에 정리했어요.
      </p>
    </>
  ),
};

const security: Guide = {
  slug: "mcp-security-checklist",
  title: "MCP 서버 설치 전에 확인할 보안 위험 5가지",
  description: "설치 스크립트, 알려진 취약점, 키 노출, 원격 서버, 버전 고정. MCP 서버를 깔기 전에 확인할 다섯 가지와 확인하는 방법이에요.",
  updated: UPDATED,
  body: (
    <>
      <p>
        MCP 서버는 내 컴퓨터에서 내 권한으로 실행되거나, 내 데이터를 다른 회사 서버로 보내요. 설치는 명령 한 줄이지만, 그 한 줄이 무엇을 하는지는 따로 확인해야 해요.
      </p>

      <h2>1. 설치할 때 실행되는 스크립트</h2>
      <p>
        npm 패키지는 <code>postinstall</code> 같은 설치 스크립트를, PyPI 소스 배포판은 <code>setup.py</code>를 설치하는 순간 실행할 수 있어요. 서버를 한 번도 쓰지 않아도
        코드가 돌아요. 패키지 페이지에서 설치 스크립트가 있는지, 있다면 무엇을 하는지 확인하세요. 외부에서 파일을 받아 바로 실행하는 스크립트는 특히 조심하세요.
      </p>

      <h2>2. 알려진 취약점</h2>
      <p>
        서버 자체나 서버가 쓰는 패키지에 이미 공개된 취약점이 있을 수 있어요. OSV(osv.dev)에서 패키지 이름과 버전으로 찾아볼 수 있어요. 취약점이 있으면 고쳐진 버전이 나왔는지
        확인하고 그 버전으로 설치하세요.
      </p>

      <h2>3. 키 노출</h2>
      <ul>
        <li>키는 환경 변수나 설정 파일의 <code>env</code>에 넣고, 링크나 채팅에 붙여 넣지 마세요.</li>
        <li>git에 올라가는 파일(<code>.mcp.json</code>, <code>.cursor/mcp.json</code>)에는 키 대신 <code>{"${이름}"}</code> 같은 변수를 적으세요.</li>
        <li>토큰을 만들 때 필요한 권한만 주세요. 읽기만 하면 되는 서버에 쓰기 권한을 주지 마세요.</li>
      </ul>

      <h2>4. 원격 서버</h2>
      <p>
        URL로 연결하는 원격 서버는 코드를 볼 수 없어요. 내가 보낸 내용이 그 회사 서버에서 처리돼요. 누가 운영하는지 확인하세요. 제품을 만든 회사가 직접 운영하는 서버(공식
        서버)인지, 도메인이 그 회사 것인지 보면 돼요. Docker 이미지나 실행 파일로만 배포되는 서버도 마찬가지로 안을 들여다보기 어려워요.
      </p>

      <h2>5. 버전을 고정하지 않은 설치</h2>
      <p>
        <code>npx -y 패키지</code>나 <code>@latest</code>로 설치하면 실행할 때마다 그때의 최신 버전을 받아요. 오늘 확인한 코드와 내일 실행되는 코드가 다를 수 있어요.{" "}
        <code>패키지@1.2.3</code>처럼 버전을 적으면 확인한 그 버전만 실행돼요. 대신 업데이트는 직접 챙겨야 해요.
      </p>

      <h2>DuoM이 대신 확인하는 것</h2>
      <p>
        {to("/ko", "DuoM")}은 서버마다 위 항목 일부를 미리 확인해서 위험 신호로 보여 줘요. 2026년 12월 12일 기준으로 내 컴퓨터에서 실행되는 서버 32,057개를 확인했어요.
      </p>
      <Table
        head={["배포 방식", "확인하는 것", "코드를 읽은 서버"]}
        rows={[
          ["npm", "설치 스크립트, 의심스러운 코드, 알려진 취약점, 등록 정보", "22,281개 중 22,128개"],
          ["PyPI", "setup.py, 의심스러운 코드, 알려진 취약점, 등록 정보", "6,214개 중 6,178개"],
          ["mcpb 번들", "번들 안의 JavaScript와 Python 코드", "2,032개 중 815개"],
          ["Docker, 실행 파일, 원격", "등록 정보만. 코드는 볼 수 없어서 \"코드 확인 불가\"로 표시", "없음"],
        ]}
      />
      <p>
        위험 신호는 &quot;이 부분을 한 번 보세요&quot;라는 표시예요. 신호가 없다고 안전하다는 보장은 아니고, 신호가 있다고 악성이라는 뜻도 아니에요. 설치 전에 서버 페이지에서
        신호와 설명을 확인하세요.
      </p>
      <p>
        설치 방법은 {to("/ko/guides/claude-code-mcp", "Claude Code")}, {to("/ko/guides/cursor-mcp", "Cursor")} 안내를 보세요.
      </p>
    </>
  ),
};

type Pick = [name: string, title: string, run: string, key: string, note: string];
const PICKS: [string, string, Pick[]][] = [
  [
    "브라우저 조작",
    "웹페이지를 열고, 클릭하고, 내용을 읽어요. 테스트나 자료 수집에 써요.",
    [
      ["io.github.microsoft/playwright-mcp", "Playwright MCP", "npm", "없음", "Microsoft 공식. 페이지 구조를 글로 읽어서 스크린샷 없이도 동작해요."],
      ["io.github.ChromeDevTools/chrome-devtools-mcp", "Chrome DevTools MCP", "npm", "없음", "Chrome 개발자 도구를 써요. 성능 측정과 콘솔 확인에 좋아요."],
      ["io.github.firecrawl/firecrawl-mcp-server", "Firecrawl", "npm, 원격", "필요", "여러 페이지를 긁어 와 정리해요. 유료 서비스의 키가 필요해요."],
    ],
  ],
  [
    "데이터베이스",
    "테이블을 조회하고 쿼리를 실행해요. 먼저 읽기 전용 계정으로 연결해 보세요.",
    [
      ["com.supabase/mcp", "Supabase", "npm, 원격", "필요", "Supabase 공식. 프로젝트와 데이터베이스를 관리해요."],
      ["io.github.mongodb-js/mongodb-mcp-server", "MongoDB", "npm, Docker", "필요", "MongoDB 공식. 연결 문자열을 넣어 써요."],
      ["io.github.ClickHouse/mcp-clickhouse", "ClickHouse", "PyPI, Docker", "필요", "ClickHouse 팀이 만들었어요. uv가 필요해요."],
    ],
  ],
  [
    "GitHub와 개발",
    "이슈, PR, 오류 기록을 에이전트가 직접 읽어요.",
    [
      ["io.github.github/github-mcp-server", "GitHub", "Docker, 원격", "필요", "GitHub 공식. Docker와 원격이라 DuoM은 코드를 볼 수 없어요."],
      ["io.github.getsentry/sentry-mcp", "Sentry", "npm, 원격", "필요", "Sentry 공식. 오류 기록을 찾아 원인을 같이 봐요."],
      ["io.github.vercel/next-devtools-mcp", "Next Devtools MCP", "npm", "없음", "Vercel이 만든 Next.js 개발 도구예요."],
    ],
  ],
  [
    "문서와 검색",
    "최신 라이브러리 문서와 웹 검색 결과를 가져와요. 모델이 모르는 새 버전을 다룰 때 좋아요.",
    [
      ["io.github.upstash/context7", "Context7", "npm, mcpb, 원격", "선택", "라이브러리의 최신 문서를 가져와요. 키 없이도 써 볼 수 있어요."],
      ["ai.exa/exa", "Exa", "원격", "서버 페이지 참고", "Exa 공식. 웹 검색과 페이지 읽기를 해요."],
      ["io.github.brave/brave-search-mcp-server", "Brave Search", "npm", "필요", "Brave 공식 웹 검색이에요."],
      ["io.github.tavily-ai/tavily-mcp", "Tavily", "npm", "필요", "Tavily 공식. 에이전트용 검색이에요."],
    ],
  ],
  [
    "디자인",
    "Figma 디자인을 읽고 코드로 옮길 때 써요.",
    [
      ["com.figma.mcp/mcp", "Figma MCP Server", "원격", "Figma 로그인", "Figma 공식 원격 서버예요."],
      ["io.github.GLips/Figma-Context-MCP", "Figma Context MCP", "npm", "필요", "Figma 개인 토큰으로 디자인 데이터를 읽어요."],
    ],
  ],
];

const picks: Guide = {
  slug: "mcp-recommendations",
  title: "용도별 MCP 서버 추천 (2026년 12월)",
  description: "브라우저, 데이터베이스, GitHub, 문서 검색, 디자인. 용도별로 많이 쓰이고 위험 신호가 없는 MCP 서버를 골랐어요.",
  updated: UPDATED,
  body: (
    <>
      <p>
        {to("/ko", "DuoM")}에 올라온 MCP 서버 약 5만 개 중에서 골랐어요. 기준은 DuoM 인기 점수(GitHub 별, 주간 다운로드, 최근 업데이트로 계산), 제품을 만든 회사가 직접
        제공하는지, 그리고 위험 신호가 없는지예요. 아래 서버는 모두 2026년 12월 12일 기준으로 위험 신호가 없었어요. 신호가 없다고 안전이 보장되는 건 아니니, 설치 전에 서버
        페이지를 한 번 보세요.
      </p>
      {/* flat h2/p/table siblings, not a wrapper: Legal builds the section list from top-level h2s */}
      {PICKS.flatMap(([title, intro, rows]) => [
        <h2 key={title}>{title}</h2>,
        <p key={`${title}-p`}>{intro}</p>,
        <Table key={`${title}-t`} head={["서버", "실행 방식", "키", "한 줄 설명"]} rows={rows.map(([name, label, run, key, note]) => [server(name, label), run, key, note])} />,
      ])}
      <h2>설치하기</h2>
      <p>
        서버 이름을 누르면 DuoM 서버 페이지로 가요. Claude Code, Cursor, VS Code, Codex 같은 도구별 설치 명령과 위험 신호가 있어요. 도구별 설치 방법은{" "}
        {to("/ko/guides/claude-code-mcp", "Claude Code")}, {to("/ko/guides/cursor-mcp", "Cursor")} 안내를 보세요.
      </p>
      <p>
        &quot;원격&quot;은 회사가 운영하는 서버에 URL로 연결한다는 뜻이에요. 설치할 게 없어서 편하지만 코드를 볼 수 없어요. 자세한 내용은{" "}
        {to("/ko/guides/mcp-security-checklist", "MCP 서버 설치 전에 확인할 보안 위험 5가지")}를 보세요.
      </p>
    </>
  ),
};

export const GUIDES: Guide[] = [claudeCode, cursor, security, picks];
