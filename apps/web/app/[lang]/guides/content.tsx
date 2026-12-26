// Korean how-to guides at /ko/guides/<slug>. Static text: no database reads, so they cost almost nothing to serve.
// Claude Code facts checked against https://code.claude.com/docs/en/mcp on 2026-12-12; Cursor paths and the deeplink
// format come from lib/install-config.ts; Antigravity against https://antigravity.google/docs/mcp and its agy 1.5.29 on 2026-12-26. The recommendation numbers are a snapshot of the catalog on that date.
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

const antigravity: Guide = {
  slug: "antigravity-mcp",
  title: "Antigravity(안티그래비티)에 MCP 서버 연결하는 법",
  description: "주소만 붙여 넣는 방법, mcp_config.json 위치와 형식, 연결 확인, 안 될 때 볼 것을 정리했어요.",
  updated: "2026년 12월 26일",
  body: (
    <>
      <p>
        Antigravity는 구글이 만든 AI 코딩 도구예요. MCP 서버를 연결하는 방법은 두 가지예요. 인터넷에 있는 원격 서버는 주소만 붙여 넣으면 되고, 내 컴퓨터에서 실행하는 서버는
        설정 파일에 적어요. 서버마다 어느 쪽인지, 무엇을 붙여 넣을지는 {to("/ko/servers", "DuoM 서버 페이지")}에서 설치할 곳을 Antigravity로 고르면 나와요.
      </p>

      <h2>원격 서버: 주소만 붙여 넣기</h2>
      <ol>
        <li>Antigravity 앱 옆 메뉴에서 <strong>Plugins</strong>를 누르고 <strong>Installed</strong>를 열어요.</li>
        <li><strong>MCP Servers</strong>의 <strong>+</strong>를 누르고, 검색 칸 옆의 <strong>+ Custom</strong>을 눌러요.</li>
        <li><strong>Server URL</strong>에 서버 주소를 넣고 <strong>Continue</strong>, <strong>Add</strong>를 차례로 눌러요.</li>
        <li>로그인이 필요한 서버는 목록에 <strong>Authenticate</strong>가 보여요. 눌러서 로그인하고, 받은 코드를 붙여 넣으세요.</li>
      </ol>
      <p>
        MCP Servers가 안 보이면 <strong>Settings &gt; General &gt; Interface Layout</strong>을 <strong>Software Engineering</strong>으로 바꾸세요. Knowledge Work 화면에서는 숨겨져 있어요.
      </p>

      <h2>내 컴퓨터에서 실행하는 서버: 설정 파일</h2>
      <Table
        head={["범위", "파일", "쓰는 곳"]}
        rows={[
          ["전체", <code key="a">~/.gemini/config/mcp_config.json</code>, "모든 프로젝트"],
          ["프로젝트", <code key="b">.agents/mcp_config.json</code>, "그 프로젝트 폴더에서만"],
        ]}
      />
      <p>
        Windows에서 전체용 파일은 <code>{"C:\\Users\\내이름\\.gemini\\config\\mcp_config.json"}</code>이에요. 앱의 MCP Servers 제목 옆 <strong>Copy Config File Path</strong>를 누르면 파일 위치가 복사돼요. 파일이 비어 있어도 괜찮아요. 아래처럼 <code>mcpServers</code> 안에 서버
        이름별로 적어요.
      </p>
      <Block>{`{
  "mcpServers": {
    "playwright": {
      "command": "npx",
      "args": ["-y", "@playwright/mcp"]
    },
    "duom": {
      "serverUrl": "https://duom.cloud/mcp"
    }
  }
}`}</Block>
      <p>
        키가 필요한 서버는 <code>env</code>에 키를 넣어요. 프로젝트용 파일은 git에 올라가기 쉬우니, 키는 전체용 파일에 두는 편이 안전해요.
      </p>

      <h2>터미널로 추가하기</h2>
      <p>Antigravity CLI를 쓴다면 명령 한 줄로도 돼요.</p>
      <Block>{`agy mcp add playwright -- npx -y @playwright/mcp
agy mcp add duom https://duom.cloud/mcp`}</Block>
      <p>DuoM CLI는 설치 전에 위험 신호를 보여 주고, 나중에 되돌릴 수 있어요. 설정 파일도 알아서 고쳐 줘요.</p>
      <Block>{`${NPX} add io.github.microsoft/playwright-mcp --client antigravity`}</Block>

      <h2>연결 확인</h2>
      <p>
        앱에서는 같은 MCP Servers 목록에서, CLI에서는 <code>/mcp</code>를 입력해서 봐요. 처음에는 서버의 기능을 쓸 때마다 허락할지 물어봐요. 안 될 때는 대부분 다음 중
        하나예요.
      </p>
      <ul>
        <li>JSON 문법 오류: 쉼표가 빠졌거나 하나 더 있는 경우가 가장 많아요.</li>
        <li>Node.js가 없음: <code>npx</code>로 실행하는 서버는 Node.js가, <code>uvx</code>로 실행하는 서버는 uv가 있어야 해요.</li>
        <li>옛 방식의 주소: Antigravity는 SSE 방식의 원격 서버를 지원하지 않아요.</li>
        <li>다른 도구의 설정을 그대로 옮김: Gemini CLI의 <code>httpUrl</code>은 읽지 않아요. <code>serverUrl</code>로 바꾸세요.</li>
      </ul>
      <p>
        무엇부터 깔지 모르겠다면 {to("/ko/start", "처음 쓰는 사람을 위한 추천")}을, 설치 전에 볼 것은{" "}
        {to("/ko/guides/mcp-security-checklist", "MCP 서버 설치 전에 확인할 보안 위험 5가지")}를 보세요.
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
        설치 방법은 {to("/ko/guides/claude-code-mcp", "Claude Code")}, {to("/ko/guides/cursor-mcp", "Cursor")}, {to("/ko/guides/antigravity-mcp", "Antigravity")} 안내를 보세요.
      </p>
    </>
  ),
};

export const GUIDES: Guide[] = [claudeCode, cursor, antigravity, security];
