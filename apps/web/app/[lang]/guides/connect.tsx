// "클로드에 ○○ 연결하는 법": one guide per service, for people who search for it in Korean and mostly use the Claude app.
// Read on 2026-12-26 at support.claude.com (connectors, local MCP servers), developers.notion.com/guides/mcp, developers.figma.com,
// and the pages of kordoc, mcp-obsidian, Local REST API and MCP for Blender. kordoc was also run in Claude Code on Windows that day.
import type { ReactNode } from "react";
import { Block } from "../docs/parts";
import { out, server, Table, to, type Guide } from "./parts";

const UPDATED = "2026년 12월 26일";

// Every <h2> stands in the guide itself, not in the shared pieces: the section list on the left is made from the body's own <h2>s (app/legal.tsx).

// A connector on Claude's own list (lib/claude-directory.json).
const Listed = ({ id, name, ko }: { id: string; name: string; ko: string }) => (
  <>
    <p>웹, 컴퓨터, 휴대폰 앱에서 모두 돼요. 설치할 것은 없어요.</p>
    <ol>
      <li>{out(`https://claude.ai/directory/${id}`, `클로드에서 ${ko} 커넥터 열기`)}를 눌러요.</li>
      <li>
        <strong>연결(Connect)</strong>을 누르고 {ko}에 로그인한 다음 허용해요.
      </li>
      <li>
        새 대화를 열고, 대화창의 <strong>+</strong> &gt; <strong>Connectors</strong>에서 {name} 스위치가 켜져 있는지 확인해요.
      </li>
    </ol>
    <p>
      직접 찾으려면 대화창의 <strong>+</strong> &gt; <strong>Connectors</strong> &gt; <strong>Manage connectors</strong>에서 <strong>+</strong>를 누르고 {name} 이름으로 검색하세요.
    </p>
  </>
);

// A server that runs on the reader's computer goes into the desktop app's settings file.
const Desktop = ({ config, children }: { config: string; children?: ReactNode }) => (
  <>
    <ol>
      <li>
        클로드 앱에서 <strong>설정(Settings) &gt; 개발자(Developer) &gt; 설정 편집(Edit Config)</strong>을 눌러요.
      </li>
      <li>
        열린 파일(<code>claude_desktop_config.json</code>)에 아래 내용을 넣고 저장해요. 이미 다른 서버가 있으면 <code>mcpServers</code> 안에 이 서버만 더해요.
      </li>
      <li>클로드 앱을 완전히 종료하고 다시 열어요. Windows는 작업 표시줄 오른쪽 아이콘에서 종료해야 꺼져요.</li>
    </ol>
    <Block>{config}</Block>
    {children}
  </>
);

const Say = ({ lines }: { lines: string[] }) => (
  <ul>
    {lines.map((l) => (
      <li key={l}>&quot;{l}&quot;</li>
    ))}
  </ul>
);

const Fails = ({ rows }: { rows: [string, ReactNode][] }) => (
  <Table head={["이럴 때", "이렇게 하세요"]} rows={rows} />
);

const COMPANY: [string, ReactNode] = ["회사 클로드 계정이에요", "Team, Enterprise 요금제는 회사 관리자가 커넥터를 먼저 켜야 해요."];
const OFF = (name: string): [string, ReactNode] => [
  "연결했는데 쓰지를 않아요",
  <>
    대화창의 <strong>+</strong> &gt; <strong>Connectors</strong>에서 {name}을 켜고, 질문에 &quot;{name}에서&quot;라고 넣어 보세요.
  </>,
];
const NO_UVX: [string, ReactNode] = [
  "spawn uvx ENOENT 오류",
  <>
    앱이 uv를 못 찾은 거예요. Windows는 <code>{`"command": "cmd"`}</code>, <code>args</code> 맨 앞에 <code>{`"/c", "uvx"`}</code>를 넣으세요. Mac은 터미널에서 <code>which uvx</code>로 나온 전체 경로를 <code>command</code>에 넣으세요.
  </>,
];
const Uv = () => (
  <>
    <p>uv는 파이썬으로 만든 서버를 실행해 주는 무료 프로그램이에요. 터미널에 한 줄을 넣고, 끝나면 터미널을 새로 여세요.</p>
    <Block label="Windows">winget install --id=astral-sh.uv -e</Block>
    <Block label="Mac">brew install uv</Block>
  </>
);
const More = ({ name, title }: { name: string; title: string }) => (
  <p>
    연결하기 전에 {server(name, `${title}의 위험 신호와 코드가 하는 일`)}을 볼 수 있어요. 다른 연결이 궁금하면 {to("/ko/connectors", "클로드 커넥터 추천")}을 보세요.
  </p>
);

const notion: Guide = {
  slug: "claude-notion",
  title: "클로드에 노션 연결하는 법, 연결이 안 될 때 볼 것",
  description: "클로드 앱과 Claude Code에 노션을 연결하는 방법이에요. 설치 없이 로그인만 하면 되고, 연결이 안 될 때 볼 것도 정리했어요.",
  updated: "2027년 1월 1일",
  servers: ["com.notion/mcp"],
  body: (
    <>
      <p>
        노션을 연결하면 클로드가 내 노션 페이지를 찾아 읽고, 새 페이지도 써 줘요. 노션이 직접 만든 공식 연결이고, 클로드와 노션 모두 무료 요금제에서 돼요.
      </p>

      <h2>클로드 앱에서 연결하기</h2>
      <Listed id="69f3a300-cc60-48c4-b237-dfac56530dbf" name="Notion" ko="노션" />

      <h2>Claude Code에서 연결하기</h2>
      <p>터미널에 이 한 줄을 넣어요.</p>
      <Block>claude mcp add --transport http notion https://mcp.notion.com/mcp</Block>
      <p>
        Claude Code를 새로 열고 <code>/mcp</code>에서 notion을 골라 로그인해요. 모든 프로젝트에서 쓰려면 <code>add</code> 뒤에 <code>--scope user</code>를 넣으세요.
      </p>
      <h3>워크스페이스가 두 개라면</h3>
      <p>같은 주소를 다른 이름으로 한 번 더 추가하고, 로그인할 때 다른 워크스페이스를 골라요.</p>
      <Block>claude mcp add --transport http notion-work https://mcp.notion.com/mcp</Block>
      <p>
        허용 화면에는 늘 첫 번째 워크스페이스가 골라져 있었어요. 꼭 직접 바꾸세요. 이렇게 하니 한 대화에서 두 곳을 모두 읽고 썼어요. 클로드 앱은 아직 한 곳만 연결돼요.
      </p>

      <h2>이렇게 말해 보세요</h2>
      <Say
        lines={[
          "노션에서 여행 준비 페이지를 찾아서 준비물만 뽑아 줘.",
          "지금까지 나눈 대화를 요약해서 노션에 새 페이지로 저장해 줘.",
          "노션 할 일 목록에서 이번 주에 끝내야 하는 것만 알려 줘.",
        ]}
      />

      <h2>연결이 안 될 때</h2>
      <Fails
        rows={[
          OFF("Notion"),
          ["\"연결 중\"에서 안 끝나요", "노션 앱이 로그인 화면을 가져갔을 수 있어요. 노션 설정에서 링크를 앱으로 여는 것을 끄고, 브라우저에서 다시 연결하세요."],
          ["페이지를 못 찾아요", "클로드는 내 노션 계정이 볼 수 있는 페이지만 봐요. 다른 워크스페이스로 로그인하지 않았는지 확인하세요."],
          ["게스트로 초대받은 노션이에요", "게스트는 연결할 수 없어요. 그 워크스페이스의 멤버여야 해요."],
          COMPANY,
          [
            "노션에 Disabled by admin이라고 나와요",
            "회사 노션 관리자가 허용한 AI만 쓸 수 있게 해 둔 거예요. 관리자에게 클로드를 허용해 달라고 하세요.",
          ],
          [
            "로그인이 자꾸 실패해요",
            <>
              커넥터에서 연결 해제(Disconnect)를 누르고 다시 연결하세요. Claude Code는 <code>/mcp</code>에서 다시 로그인해요.
            </>,
          ],
        ]}
      />
      <p>
        노션 토큰을 만들어 넣으라는 글은 옛 방법이에요. 그 방법에 쓰는 <code>notion-mcp-server</code>는 노션이 더 이상 관리하지 않아요.
      </p>

      <h2>알아 둘 것</h2>
      <p>클로드는 내 노션 권한을 그대로 써요. 내가 고칠 수 있는 페이지는 클로드도 고칠 수 있으니, 처음에는 고치기 전에 물어보게 두세요.</p>
      <More name="com.notion/mcp" title="노션 서버" />
    </>
  ),
};

const hwp: Guide = {
  slug: "claude-hwp",
  title: "클로드로 한글 파일(HWP) 읽는 법",
  description: "클로드가 hwp, hwpx 파일을 읽게 하는 세 가지 방법이에요. PDF로 올리거나, Claude Code에 그대로 주거나, 무료 도구 kordoc을 연결해요. 직접 해 본 결과도 적었어요.",
  updated: "2027년 1월 1일",
  servers: ["io.github.chrisryugj/kordoc"],
  body: (
    <>
      <p>
        한글 파일을 클로드에 그냥 주면 못 읽거나, 일부를 빠뜨릴 때가 있어요. 연습용 안내문으로 해 봤더니 맨 아래 할인 문장을 놓쳐서 금액을 틀렸어요(
        {out("https://www.youtube.com/shorts/_rfXSrap-cY", "1분 영상")}).
      </p>

      <h2>한 번만 읽으면 된다면: PDF로 저장하기</h2>
      <p>
        한글에서 <strong>파일 &gt; PDF로 저장하기</strong>로 저장하고, 그 PDF를 클로드 대화창에 올리세요. 설치할 것이 없어요.
      </p>

      <h2>Claude Code를 쓴다면: 그냥 물어보기</h2>
      <p>
        한글 파일이 있는 폴더에서 Claude Code를 열고 물어보세요. 명령을 실행해도 되는지 물으면 내용을 보고 허용해요. 허용하지 않으면 파일 앞부분만 읽어요.
      </p>
      <p>
        2027년 1월 1일에 위 안내문으로 시험했어요. 허용한 두 번은 맨 아래 할인까지 읽고 금액을 맞혔고, 막아 둔 열한 번은 한 번도 못 맞혔어요. 끝까지 읽었는지는 이렇게 물어보면 알 수 있어요.
      </p>
      <Say lines={["안내문.hwp의 맨 마지막 항목 두 개를 글자 그대로 옮겨 줘. 끝까지 못 읽었으면 못 읽었다고 말해 줘."]} />

      <h2>자주 읽는다면: kordoc 연결하기</h2>
      <p>
        kordoc은 hwp와 hwpx를 AI가 읽을 수 있는 글로 바꿔 주는 무료 도구예요. 한국 공무원이 만들었어요. 내 컴퓨터에서 실행되고, {out("https://nodejs.org/ko", "Node.js")} 20 이상이 있어야 해요.
      </p>
      <h3>Claude Code</h3>
      <Block label="Windows (PowerShell)">{"claude mcp add kordoc '--' cmd /c npx -y kordoc mcp"}</Block>
      <Block label="Mac">claude mcp add kordoc -- npx -y kordoc mcp</Block>
      <h3>클로드 앱</h3>
      <p>컴퓨터에 설치한 앱에서만 돼요. 웹과 휴대폰에서는 이 방법을 쓸 수 없어요.</p>
      <Desktop
        config={`{
  "mcpServers": {
    "kordoc": {
      "command": "cmd",
      "args": ["/c", "npx", "-y", "kordoc", "mcp"]
    }
  }
}`}
      >
        <p>
          Mac은 <code>command</code>를 <code>{`"npx"`}</code>로, <code>args</code>를 <code>{`["-y", "kordoc", "mcp"]`}</code>로 바꾸세요.
        </p>
      </Desktop>

      <h2>이렇게 말해 보세요</h2>
      <Say
        lines={[
          "안내문.hwp 읽고 신청 기간과 준비물만 알려 줘.",
          "이 폴더에 있는 hwp 파일을 모두 읽고 한 줄씩 요약해 줘.",
          "C:\\Users\\내이름\\Desktop\\안내문.hwp에서 표만 뽑아 줘.",
        ]}
      />
      <p>
        클로드 앱에서는 파일 위치까지 적어야 해요. Windows에서 파일을 <strong>Shift + 오른쪽 클릭</strong>하고 <strong>경로로 복사</strong>를 누르면 돼요.
      </p>

      <h2>직접 해 봤어요</h2>
      <p>2026년 12월 26일에 Windows의 Claude Code에 kordoc을 연결하고, 연습용으로 만든 코딩교실 안내문(hwp)을 주었어요.</p>
      <Table
        head={["물어본 것", "답", "걸린 시간"]}
        rows={[
          ["반마다 요일, 시간, 수강료, 재료비를 표로 정리", "세 반 모두 맞았어요", "14초"],
          ["이 동네에 사는 중학생이 내는 돈", "맨 아래 50% 할인까지 읽고 15,000원으로 맞혔어요", "12초"],
        ]}
      />
      <p>클로드 앱에서는 아직 해 보지 않았어요. 위 방법은 클로드와 kordoc의 안내를 따른 거예요.</p>

      <h2>연결이 안 될 때</h2>
      <Fails
        rows={[
          ["npx를 찾을 수 없다고 나와요", "Node.js를 설치하고 터미널이나 클로드 앱을 완전히 껐다 켜세요."],
          [
            "Windows 앱에서 서버가 안 켜져요",
            <>
              <code>command</code>가 <code>{`"npx"`}</code>로 되어 있으면 위처럼 <code>{`"cmd"`}</code>로 바꾸세요.
            </>,
          ],
          ["처음 연결할 때 시간이 초과돼요", "kordoc을 처음 내려받느라 늦게 켜진 거예요. 잠시 뒤 Claude Code나 클로드 앱을 다시 여세요."],
          ["파일을 못 읽었다고 해요", "암호가 걸렸거나 배포용으로 잠근 문서인지 확인하세요."],
          ["스캔한 문서가 오래 걸려요", "글자를 알아보는 파일(약 18MB)을 처음 한 번 내려받아서 그래요."],
        ]}
      />

      <h2>알아 둘 것</h2>
      <p>파일은 내 컴퓨터에서 바꾸지만, 읽은 글은 클로드로 보내져요. 주민등록번호 같은 개인정보가 든 문서는 주지 마세요. 금액이나 날짜는 원본과 한 번 비교하세요.</p>
      <More name="io.github.chrisryugj/kordoc" title="kordoc" />
    </>
  ),
};

const figma: Guide = {
  slug: "claude-figma",
  title: "클로드에 피그마 연결하는 법과 무료 한도",
  description: "클로드 앱과 Claude Code에 피그마를 연결하고, 디자인을 읽히고 코드로 바꾸는 방법이에요. 요금제마다 몇 번 쓸 수 있는지도 적었어요.",
  updated: UPDATED,
  servers: ["com.figma.mcp/mcp"],
  body: (
    <>
      <p>
        피그마를 연결하면 클로드가 디자인의 배치, 색, 부품을 읽고 코드로 옮겨 줘요. 피그마가 직접 만든 공식 연결이에요. 무료 요금제도 되지만, 읽을 수 있는 횟수가 적어요.
      </p>

      <h2>클로드 앱에서 연결하기</h2>
      <Listed id="c758d038-d8eb-4421-b426-9dd68dc7f84a" name="Figma" ko="피그마" />

      <h2>Claude Code에서 연결하기</h2>
      <p>피그마는 플러그인으로 설치하라고 권해요. 연결과 피그마용 스킬이 함께 들어가요.</p>
      <Block>claude plugin install figma@claude-plugins-official</Block>
      <p>플러그인을 못 쓰면 주소로 연결해요.</p>
      <Block>claude mcp add --transport http figma https://mcp.figma.com/mcp</Block>
      <p>
        Claude Code를 새로 열고 <code>/mcp</code>에서 figma를 고른 다음 <strong>Authenticate</strong>, <strong>Allow access</strong>를 눌러요.
      </p>

      <h2>무료로 몇 번 쓸 수 있나요?</h2>
      <p>디자인을 읽는 횟수에 한도가 있어요. 한 번 물어볼 때 여러 번 읽을 수도 있어서, 무료라면 작은 화면 하나씩 물어보는 게 좋아요.</p>
      <Table
        head={["요금제와 좌석", "읽는 횟수"]}
        rows={[
          ["무료(Starter)", "한 달 20번"],
          ["유료 요금제의 View, Collab 좌석", "한 달 20번"],
          ["유료 요금제의 Dev 좌석", "하루 200번 (Enterprise는 600번)"],
          ["Professional, 교육용의 Full 좌석", "하루 5,000번"],
        ]}
      />
      <p>
        피그마에 새로 그리거나 고치는 기능은 이 횟수에 들어가지 않는 것도 있어요. 한도는 바뀔 수 있으니{" "}
        {out("https://developers.figma.com/docs/figma-mcp-server/rate-limits-access/", "피그마 안내")}에서 확인하세요.
      </p>

      <h2>디자인 읽히기</h2>
      <ol>
        <li>
          피그마에서 화면 하나를 <strong>오른쪽 클릭</strong>하고 <strong>Copy link to selection</strong>을 눌러요.
        </li>
        <li>클로드에 링크를 붙여 넣고 할 일을 말해요.</li>
      </ol>
      <h2>이렇게 말해 보세요</h2>
      <Say
        lines={[
          "이 화면의 배치와 색을 설명해 줘. 파일은 고치지 마. (링크)",
          "이 버튼을 HTML과 CSS로 만들어 줘. (링크)",
          "로그인 과정을 FigJam에 순서도로 그려 줘.",
        ]}
      />

      <h2>연결이 안 될 때</h2>
      <Fails
        rows={[
          OFF("Figma"),
          ["rate limit이라고 나와요", "읽는 횟수를 다 쓴 거예요. 무료는 다음 달에 다시 쓸 수 있어요."],
          [
            "파일을 볼 수 없다고 해요",
            <>
              &quot;피그마의 whoami로 어떤 계정인지 알려 줘&quot;라고 해 보세요. 그 계정으로 파일이 열려야 해요.
            </>,
          ],
          ["연결은 됐는데 기능이 안 보여요", "피그마에 다시 로그인하고 클로드를 껐다 켜세요."],
          COMPANY,
        ]}
      />
      <More name="com.figma.mcp/mcp" title="피그마 서버" />
    </>
  ),
};

const obsidian: Guide = {
  slug: "claude-obsidian",
  title: "클로드에 옵시디언 연결하는 법",
  description: "클로드가 옵시디언 노트를 찾고, 읽고, 새로 쓰게 하는 방법이에요. 플러그인 켜기부터 연결이 안 될 때까지 순서대로 적었어요.",
  updated: "2027년 1월 1일",
  servers: ["io.github.MarkusPfundstein/mcp-obsidian"],
  body: (
    <>
      <p>
        옵시디언 노트는 내 컴퓨터에 있어서, 클로드도 <strong>컴퓨터에 설치한 앱</strong>이나 Claude Code여야 해요. 웹과 휴대폰에서는 이 방법을 쓸 수 없어요. 필요한 것은 모두 무료예요.
      </p>

      <h2>1. 옵시디언에서 플러그인 켜기</h2>
      <ol>
        <li>
          옵시디언 <strong>설정 &gt; 커뮤니티 플러그인(Community plugins)</strong>에서 <strong>Local REST API with MCP</strong>를 찾아 설치하고 켜요. 이미 쓰고 있다면 5.6.0 이상으로 올리세요. 그 아래 버전에는 키를 가진 쪽이 보관함 밖의 파일까지 건드릴 수 있는 {out("https://github.com/coddingtonbear/obsidian-local-rest-api/security/advisories/GHSA-h363-vqpq-479g", "보안 문제")}가 있어요.
        </li>
        <li>
          <strong>설정 &gt; Local REST API</strong>를 열고 API 키를 복사해요. 이 키가 있으면 내 노트를 모두 볼 수 있으니 다른 사람에게 보내지 마세요.
        </li>
      </ol>

      <h2>2. uv 설치하기</h2>
      <Uv />

      <h2>3. 클로드에 연결하기</h2>
      <h3>클로드 앱</h3>
      <Desktop
        config={`{
  "mcpServers": {
    "obsidian": {
      "command": "uvx",
      "args": ["mcp-obsidian"],
      "env": { "OBSIDIAN_API_KEY": "복사한_키" }
    }
  }
}`}
      />
      <h3>Claude Code</h3>
      <Block label="Windows (PowerShell)">{"claude mcp add obsidian -e OBSIDIAN_API_KEY=복사한_키 '--' uvx mcp-obsidian"}</Block>
      <Block label="Mac">claude mcp add obsidian -e OBSIDIAN_API_KEY=복사한_키 -- uvx mcp-obsidian</Block>

      <p>쓰는 동안에는 옵시디언이 켜져 있어야 해요.</p>

      <h2>이렇게 말해 보세요</h2>
      <Say
        lines={[
          "옵시디언에서 지난번 회의 노트를 찾아서 요약해 줘.",
          "옵시디언 노트 중에 독서 이야기가 나오는 것만 모아 줘.",
          "이 내용을 옵시디언에 '오늘 배운 것'이라는 새 노트로 저장해 줘.",
        ]}
      />

      <h2>연결이 안 될 때</h2>
      <Fails
        rows={[
          NO_UVX,
          ["연결을 거부당했다고 나와요", "옵시디언이 꺼져 있거나 플러그인이 꺼진 거예요. 옵시디언을 먼저 켜세요."],
          [
            "보관함(vault)을 두 개 열었어요",
            "두 보관함이 같은 번호(27124)를 써서 하나만 켜져요. 하나를 닫거나, 한쪽 플러그인 설정에서 번호를 바꾸세요.",
          ],
          ["401이나 키 오류가 나와요", "플러그인 설정의 키를 다시 복사해서 넣고, 클로드를 껐다 켜세요."],
          ["40084 오류가 나와요", "새 플러그인에서는 제목 아래에 줄을 넣는 기능이 실패해요. 노트 맨 끝에 넣어 달라고 하세요."],
        ]}
      />

      <h2>알아 둘 것</h2>
      <p>이 서버는 노트를 고치고 지울 수도 있어요. 처음에는 보관함을 복사해 두고, 클로드가 지우려고 할 때 허락할지 꼭 읽어 보세요.</p>
      <More name="io.github.MarkusPfundstein/mcp-obsidian" title="옵시디언 서버" />
    </>
  ),
};

const blender: Guide = {
  slug: "claude-blender",
  title: "클로드에 블렌더 연결하는 법 (블렌더 MCP)",
  description: "말로 부탁하면 클로드가 블렌더에서 3D를 만들어요. 설치 한 줄로 연결하는 방법과 연결이 안 될 때 볼 것이에요.",
  updated: "2027년 1월 1일",
  servers: ["io.github.ahujasid/mcp-for-blender"],
  body: (
    <>
      <p>
        블렌더를 연결하면 &quot;방에 책상이랑 의자 놓아 줘&quot;처럼 말로 3D를 만들 수 있어요. 여기서는 가장 많이 쓰이는 무료 도구인 MCP for Blender를 써요. 이 도구로{" "}
        {out("https://www.youtube.com/shorts/EaTjssJFjq4", "평면도 한 장을 3D 집으로 만든 영상")}도 있어요.
      </p>
      <p>
        내 컴퓨터의 블렌더를 움직이는 거라서, 클로드도 <strong>컴퓨터에 설치한 앱</strong>이나 Claude Code여야 해요. 블렌더는 3.0 이상이면 돼요.
      </p>

      <h2>1. uv 설치하기</h2>
      <Uv />

      <h2>2. 한 줄로 연결하기</h2>
      <p>새로 연 터미널에 이 한 줄을 넣어요. 컴퓨터에 있는 AI 앱을 찾아서 어디에 연결할지 묻고, 블렌더 애드온도 설치해 줘요.</p>
      <Block>uvx mcp-for-blender setup</Block>

      <h2>3. 켜기</h2>
      <ol>
        <li>클로드를 완전히 종료하고 다시 열어요. Windows는 작업 표시줄 오른쪽 아이콘에서 종료해야 꺼져요.</li>
        <li>
          블렌더를 열고 <strong>N</strong> 키를 눌러 옆에 <strong>MCP for Blender</strong> 탭이 있는지 봐요. 꺼져 있으면 <strong>Start MCP Server</strong>를 눌러요.
        </li>
        <li>클로드에게 만들고 싶은 것을 말해요.</li>
      </ol>

      <h2>직접 연결하기</h2>
      <p>한 줄 설치가 안 되면 애드온과 연결을 따로 해요. 먼저 애드온이에요.</p>
      <Block>uvx mcp-for-blender install-addon</Block>
      <p>
        블렌더 <strong>Edit &gt; Preferences &gt; Add-ons</strong>에서 <strong>MCP for Blender</strong>를 켜요. 그다음 클로드에 연결해요.
      </p>
      <h3>Claude Code</h3>
      <Block label="Windows (PowerShell)">{"claude mcp add blender '--' uvx mcp-for-blender"}</Block>
      <Block label="Mac">claude mcp add blender -- uvx mcp-for-blender</Block>
      <h3>클로드 앱</h3>
      <Desktop
        config={`{
  "mcpServers": {
    "blender": {
      "command": "uvx",
      "args": ["mcp-for-blender"]
    }
  }
}`}
      />

      <h2>이렇게 말해 보세요</h2>
      <Say
        lines={[
          "블렌더에 나무 책상을 만들고 위에 노트북을 올려 줘.",
          "지금 장면을 보고 조명을 저녁 분위기로 바꿔 줘.",
          "가로 4m, 세로 3m인 방을 만들고 창문을 하나 내 줘.",
        ]}
      />

      <h2>연결이 안 될 때</h2>
      <Fails
        rows={[
          NO_UVX,
          ["블렌더에 연결하지 못했다고 나와요", "블렌더가 열려 있고 애드온의 서버가 켜져 있는지 보세요. 첫 번째 부탁만 실패하고 그다음부터 되기도 해요."],
          [
            "연결됐다는데 대답이 없거나 Incomplete JSON response가 나와요",
            "블렌더 공식 애드온도 설치돼 있는지 보세요. 둘이 같은 포트를 써서 하나만 켜져요. 블렌더 설정에서 하나를 끄고 블렌더를 다시 여세요.",
          ],
          ["시간 초과(timeout)가 나와요", "한 번에 하나씩 작게 나눠서 부탁하세요."],
          ["클로드 앱과 Cursor에 둘 다 연결했어요", "한 번에 하나만 켜세요."],
          ["Windows에서 4551 오류가 나와요", "Windows의 스마트 앱 컨트롤이 막은 거예요. 만든 사람의 안내에 다른 설치 방법이 있어요."],
        ]}
      />

      <h2>알아 둘 것</h2>
      <ul>
        <li>클로드가 블렌더 안에서 코드를 실행해요. 시작하기 전에 작업을 꼭 저장하세요.</li>
        <li>이 도구는 어떤 기능을 썼는지 같은 사용 기록을 이름 없이 보내요. 부탁한 말과 화면은 내가 켜야만 보내요.</li>
        <li>
          블렌더가 직접 만든 {server("org.blender/mcp", "공식 블렌더 MCP")}도 있어요. 블렌더 5.1 이상과 컴퓨터용 클로드 앱에서 돼요.
        </li>
      </ul>
      <More name="io.github.ahujasid/mcp-for-blender" title="MCP for Blender" />
    </>
  ),
};

// Read on 2026-12-30 at open.law.go.kr (mcpConnectGuide.do, mcpRelease.do) and in the README of korean-law-mcp. The three questions were asked in
// Claude Code (Haiku 5.5) and the wrong addresses tried there that day; the steps in the apps are the ministry's.
const LAW = "https://www.law.go.kr/lawmcp";
const law: Guide = {
  slug: "claude-law",
  title: "클로드에 법령 MCP 연결하는 법: 법제처 공식 서버",
  description: "클로드에 법제처 공식 법령 MCP를 연결하는 방법이에요. 인증키는 필요 없어요. ChatGPT와 제미나이에서 다른 점, 연결 오류 해결법, 직접 물어본 결과도 적었어요.",
  updated: "2026년 12월 30일",
  servers: ["kr.go.law/lawmcp", "io.github.chrisryugj/korean-law-mcp"],
  body: (
    <>
      <p>
        법제처가 2026년 11월에 공식 법령 MCP를 열었어요. 연결하면 클로드가 법령, 판례, 조례를 국가법령정보센터에서 찾아 원문과 출처로 답해요. 회원가입과 인증키는 필요 없어요.
      </p>
      <Block label="커넥터 주소">{LAW}</Block>

      <h2>클로드 앱에서 연결하기</h2>
      <ol>
        <li>
          {out(`https://claude.ai/customize/connectors?${new URLSearchParams({ modal: "add-custom-connector", connectorName: "법령", connectorUrl: LAW })}`, "클로드에서 추가 화면 열기")}를 눌러요. 이름과 주소가 채워져 있어요.
        </li>
        <li>
          <strong>계속</strong>을 눌러요. &quot;서버를 확인할 수 없습니다&quot;가 나오면, 주소가 위와 같은지 보고 <strong>그래도 계속</strong>을 눌러요. 로그인 방식을 자동으로 못 찾았다는 뜻이에요.
        </li>
        <li>
          인증에서 <strong>로그인 없음</strong>을 고르고 <strong>추가</strong>를 눌러요. 처음에는 &quot;지금 로그인&quot;이 골라져 있어요.
        </li>
        <li>
          새 대화를 열고, 대화창의 <strong>+</strong> &gt; <strong>커넥터</strong>에서 켜요.
        </li>
      </ol>
      <p>무료 요금제에서는 이렇게 직접 추가하는 커넥터를 하나만 쓸 수 있어요.</p>

      <h2>Claude Code에서 연결하기</h2>
      <Block>{`claude mcp add --scope user --transport http law-mcp ${LAW}`}</Block>
      <p>
        Claude Code를 새로 열고 <code>/mcp</code>에서 연결됐는지 보세요.
      </p>

      <h2>ChatGPT와 제미나이</h2>
      <p>주소는 같아요. 화면 그림은 {out("https://open.law.go.kr/LSO/mcp/mcpConnectGuide.do", "법제처 연결 안내")}에 있어요.</p>
      <ul>
        <li>
          ChatGPT: <strong>플러그인 &gt; 추가 &gt; 사용자 지정 MCP 서버 추가</strong>. 인증을 OAuth에서 <strong>인증 없음</strong>으로 꼭 바꾸세요.
        </li>
        <li>
          제미나이 데스크톱 앱: <strong>맞춤설정 &gt; 커넥터 &gt; + 맞춤</strong>. 추가설정은 비워 두세요.
        </li>
      </ul>

      <h2>직접 물어봤어요</h2>
      <p>2026년 12월 30일에 Claude Code에서 물어본 결과예요. 가장 작은 모델인 Haiku로 했어요.</p>
      <ul>
        <li>
          &quot;임금명세서를 안 주면 과태료가 얼마야?&quot;
          <br />
          1차 30만원, 2차 50만원, 3차 이상 100만원. 근로기준법 시행령 별표 7을 찾아 답했고, 법제처 안내의 금액과 같았어요.
        </li>
        <li>
          &quot;이 문장의 법 조항이 맞는지 확인해줘: 부당해고를 당하면 근로기준법 제28조에 따라 해고일부터 90일 이내에 노동위원회에 구제신청을 할 수 있다.&quot;
          <br />
          틀린 곳을 찾았어요. 원문은 90일이 아니라 &quot;3개월 이내&quot;예요.
        </li>
      </ul>
      <p>금액을 물을 때는 &quot;별표까지 찾아줘&quot;라고 하세요. 과태료 금액은 보통 별표에 있어요.</p>

      <h2>연결이 안 될 때</h2>
      <Fails
        rows={[
          [
            "MCP endpoint not found 오류",
            <>
              주소가 틀렸어요. <code>https</code>로 시작하고 <code>lawmcp</code>는 모두 소문자여야 해요. <code>http</code>나 <code>LawMcp</code>로 넣으면 이 오류가 나왔어요.
            </>,
          ],
          ["로그인하라고 나와요", "인증을 잘못 골랐어요. 커넥터를 지우고 다시 추가하면서 로그인 없음을 고르세요."],
          ["주소를 브라우저로 열면 화면이 안 나와요", "정상이에요. 사람이 보는 페이지가 아니라 AI가 쓰는 주소예요."],
          [
            "연결했는데 인터넷 검색만 해요",
            <>
              대화창의 <strong>+</strong> &gt; <strong>커넥터</strong>에서 켜져 있는지 보고, 질문 앞에 &quot;법령 도구 활용해서&quot;를 붙이세요.
            </>,
          ],
          COMPANY,
          [
            "예전부터 쓰던 법령 MCP가 안 돼요",
            <>
              주소에 <code>korean-law-mcp.fly.dev</code>가 있으면 2026년 11월 17일에 끝난 주소예요. 만든 사람이 {out("https://github.com/chrisryugj/korean-law-mcp", "새 주소")}를 안내하고 있어요.
            </>,
          ],
        ]}
      />

      <h2>korean-law-mcp와 다른 점</h2>
      <p>
        {server("io.github.chrisryugj/korean-law-mcp", "korean-law-mcp")}는 법제처보다 먼저 나온, 개인이 만든 서버예요. 법제처의 공개 자료를 쓰고 조약까지 찾아 줘요. 인증키 없이도 되지만 여러 사람이 한도를 나눠 써요. 질문은 법제처가 아니라 만든 사람의 서버로 가요.
      </p>

      <h2>알아 둘 것</h2>
      <ul>
        <li>찾는 말이 법제처 서버로 가요. 이름, 연락처, 사건 상대방 같은 개인정보는 빼고 물어보세요.</li>
        <li>막 바뀐 법은 늦게 나올 수 있어요. 중요한 내용은 답에 붙은 law.go.kr 링크로 원문을 확인하세요.</li>
        <li>답은 법률 상담이 아니에요. 내 사건은 전문가에게 물어보세요.</li>
      </ul>
      <p>
        {server("kr.go.law/lawmcp", "법제처 서버의 DuoM 페이지")}도 볼 수 있어요. 네이버, 카카오, 자격증은 {to("/ko/guides/korea-mcp", "한국 서비스 공식 서버 안내")}에 있어요.
      </p>
    </>
  ),
};

// Read on 2026-12-30: PlayMCP's list of 611 servers and their tools, Kakao's own help for Claude, cs.kakao.com (saving a chat, Hearts) and
// developers.kakao.com (sending to friends). PlayMCP was not signed in to. The chat summary was tried in Claude Code with a made-up chat file.
const PLAY = (id: number, text: string) => out(`https://playmcp.kakao.com/mcp/${id}`, text);
const kakao: Guide = {
  slug: "claude-kakaotalk",
  title: "클로드에 카카오톡 연결하는 법: 보내기, 읽기, 대화 분석",
  description: "클로드에 카카오톡을 연결하는 방법이에요. 카카오 공식 PlayMCP로 되는 것과 안 되는 것, 카톡 대화를 파일로 저장해 분석하는 방법을 적었어요.",
  updated: "2026년 12월 30일",
  servers: ["com.kakao/playmcp", "io.github.seunggabi/agent-kakao"],
  body: (
    <>
      <p>
        카카오의 공식 연결은 PlayMCP예요. 나에게 카톡 보내기는 되지만, 친구에게 보내거나 대화를 읽는 도구는 PlayMCP 목록 611개에서 못 찾았어요. 대화 분석은 연결 없이 파일로 할 수 있어요.
      </p>
      <Table
        head={["하고 싶은 일", "방법"]}
        rows={[
          ["나에게 카톡 보내기", "PlayMCP의 카카오톡 나챗방"],
          ["일정, 친구 생일 보기", "PlayMCP의 톡캘린더"],
          ["장소, 길 찾기", "PlayMCP의 카카오맵"],
          ["선물 고르기", "PlayMCP의 카카오톡 선물하기"],
          ["대화 요약, 분석", "대화를 파일로 저장해서 올리기"],
          ["친구에게 보내기, 대화 바로 읽기", "공식 도구를 못 찾았어요"],
        ]}
      />

      <h2>클로드 앱에서 연결하기</h2>
      <p>PlayMCP는 PC 웹에서 준비해요. 만 14세부터 쓸 수 있어요.</p>
      <ol>
        <li>{out("https://playmcp.kakao.com", "PlayMCP")}에 카카오 계정으로 로그인해요.</li>
        <li>
          {PLAY(1, "카카오톡 나챗방")}을 열고 <strong>도구함에 추가</strong>를 눌러요. {PLAY(2, "톡캘린더")}, {PLAY(3, "카카오맵")}, {PLAY(5, "선물하기")}도 필요하면 담아요.
        </li>
        <li>
          {out("https://claude.ai/directory/34269403-d1cc-468f-8c0d-4bd01e8042c8", "클로드에서 PlayMCP 커넥터 열기")}를 누르고 <strong>연결</strong>을 눌러요.
        </li>
        <li>PlayMCP에서 쓴 카카오 계정으로 로그인하고 동의해요.</li>
      </ol>

      <h2>Claude Code에서 연결하기</h2>
      <Block>claude mcp add --scope user --transport http playmcp https://playmcp.kakao.com/mcp</Block>
      <p>
        Claude Code를 새로 열고 <code>/mcp</code>에서 playmcp를 골라 로그인해요. 도구함은 위와 같이 먼저 채워요.
      </p>

      <h2>이렇게 말해 보세요</h2>
      <Say
        lines={[
          "이 대화를 세 줄로 줄여서 내 카톡으로 보내 줘.",
          "이번 달에 생일인 친구를 톡캘린더에서 알려 줘.",
          "금요일 저녁 7시에 치과 예약을 톡캘린더에 넣어 줘.",
        ]}
      />

      <h2>카톡 대화 분석하기</h2>
      <p>대화를 텍스트 파일로 저장해서 클로드 대화창에 올리면 돼요. MCP는 필요 없어요.</p>
      <ul>
        <li>
          Windows: 채팅방 <strong>메뉴(≡) &gt; 대화 내용 &gt; 대화 내보내기</strong>
        </li>
        <li>
          Mac: 채팅방 <strong>메뉴(≡) &gt; 채팅방 설정 &gt; 대화 내용 관리 &gt; 대화 내용 저장</strong>
        </li>
        <li>
          휴대폰: 채팅방 <strong>메뉴(≡) &gt; 설정 &gt; 대화내용 내보내기</strong>
        </li>
      </ul>
      <p>파일을 올리고 이렇게 물어보세요.</p>
      <Say lines={["이 대화에서 정해진 것, 아직 안 정한 것, 누가 무엇을 하기로 했는지 표로 정리해 줘."]} />
      <p>
        2026년 12월 30일에 여행 계획을 짜는 대화를 지어내 Claude Code에 물어봤어요. 장소, 날짜, 회비, 맡은 일을 맞게 정리했고, 렌터카는 아직 안 정했다고 답했어요.
      </p>
      <p>
        클로드에 올리지 않는 방법도 있어요. 카카오톡에 하츠(Hearts)가 있으면 &quot;지민이랑 최근 대화 분석해줘&quot;처럼 말하면 돼요({out("https://cs.kakao.com/helps_html/1073213586", "카카오 고객센터")}).
      </p>

      <h2>친구에게 보내기가 안 되는 이유</h2>
      <p>
        카카오는 같은 서비스에 로그인한 친구끼리만 메시지를 보내게 해요. 앱을 만든 사람이 카카오의 심사도 받아야 해요({out("https://developers.kakao.com/docs/latest/ko/kakaotalk-message/common", "카카오디벨로퍼스 안내")}). 그래서 클로드가 쓴 글은 나에게 보낸 다음, 카카오톡에서 친구에게 직접 전달하는 것이 가장 간단해요.
      </p>

      <h2>비공식 서버를 쓰기 전에</h2>
      <p>
        컴퓨터의 카카오톡 창을 대신 움직여 대화를 읽고 보내는 서버도 있어요. {server("io.github.seunggabi/agent-kakao", "agent-kakao")}가 그중 하나예요. 카카오가 만든 것이 아니고, 만든 사람도 &quot;자동화로 계정 이용이 제한될 수 있습니다&quot;라고 적어 두었어요.
      </p>
      <p>꼭 써야 한다면 보내기는 끄고, 읽을 채팅방만 정해서 쓰세요.</p>

      <h2>연결이 안 될 때</h2>
      <Fails
        rows={[
          ["카카오톡 도구가 안 보여요", "PlayMCP 도구함에 담았는지 보세요. 담은 도구만 클로드에 나와요."],
          ["로그인했는데 도구함이 비어 있어요", "PlayMCP와 클로드에서 같은 카카오 계정으로 로그인했는지 보세요."],
          [
            "연결했는데 쓰지를 않아요",
            <>
              대화창의 <strong>+</strong> &gt; <strong>커넥터</strong>에서 PlayMCP를 켜고, 질문에 &quot;PlayMCP에서&quot;라고 넣어 보세요.
            </>,
          ],
          COMPANY,
        ]}
      />

      <h2>알아 둘 것</h2>
      <ul>
        <li>카톡 대화에는 다른 사람의 말이 있어요. 올리기 전에 물어보고, 이름과 연락처는 지우세요.</li>
        <li>PlayMCP에는 카카오가 아닌 곳이 만든 도구도 많아요. 담기 전에 만든 곳을 보세요.</li>
        <li>
          연결을 끊으려면 PlayMCP <strong>설정 &gt; 연결된 서비스</strong>에서 클로드를 지워요.
        </li>
      </ul>
      <p>
        {server("com.kakao/playmcp", "PlayMCP의 DuoM 페이지")}도 볼 수 있어요. 네이버와 다른 서비스는 {to("/ko/guides/korea-mcp", "한국 서비스 공식 서버 안내")}에 있어요.
      </p>
    </>
  ),
};

// Read on 2026-12-31: robots.txt of 13 Naver addresses, support.claude.com/en/articles/8896518 (Anthropic's robots), help.naver.com (IMAP, application
// passwords), developers.naver.com notice 33400, newspim.com/news/view/20200413000737 (the blog writing API) and the README of naver-mcp 0.8.0.
// Three Naver pages were tried in Claude Code that day. naver-mcp was not connected to a real account.
const MCPB = "https://github.com/mrshinds/naver-mcp/releases/download/v0.8.0/naver-mcp-0.8.0.mcpb";
const naver: Guide = {
  slug: "claude-naver",
  title: "클로드에 네이버 연결하는 법: 블로그가 안 읽히는 이유, 메일, 캘린더",
  description: "클로드가 네이버 블로그, 카페, 뉴스를 못 읽는 이유와 대신 할 수 있는 방법이에요. 네이버 메일과 캘린더를 클로드에 연결하는 순서도 적었어요.",
  updated: "2026년 12월 31일",
  servers: ["io.github.mrshinds/naver-mcp", "com.worksmobile/mcp"],
  body: (
    <>
      <p>
        블로그, 카페, 뉴스는 네이버가 AI의 접근을 막아 두어서 클로드가 주소만으로는 못 읽어요. 메일과 캘린더는 연결할 수 있어요.
      </p>
      <Table
        head={["하고 싶은 일", "방법"]}
        rows={[
          ["블로그, 카페, 뉴스 읽기", "주소로는 안 돼요. 글을 복사해서 붙여넣기"],
          ["네이버 메일 찾기, 답장 쓰기", "naver-mcp (개인이 만든 서버)"],
          ["네이버 캘린더 보기, 일정 넣기", "naver-mcp (개인이 만든 서버)"],
          ["회사 네이버웍스", "네이버웍스 공식 서버"],
          ["블로그에 자동으로 글 올리기", "공식 방법을 못 찾았어요"],
        ]}
      />

      <h2>블로그가 안 읽히는 이유</h2>
      <p>
        사이트는 어떤 로봇이 들어와도 되는지 robots.txt라는 파일에 적어 두어요. {out("https://blog.naver.com/robots.txt", "네이버 블로그의 파일")}은 클로드의 로봇(ClaudeBot, Claude-SearchBot)과 ChatGPT, 퍼플렉시티의 로봇을 모두 막아요. AI가 학습하거나 답을 찾으려고 들어오는 것을 금지한다는 문장도 있어요.
      </p>
      <p>
        카페, 뉴스, 지식iN, 지도, 스마트스토어도 같아요. 클로드의 로봇은 이 파일을 지켜요({out("https://support.claude.com/en/articles/8896518", "Anthropic 안내")}).
      </p>
      <p>
        2026년 12월 31일에 Claude Code에서 네이버 블로그, 모바일 블로그, 뉴스를 하나씩 열어 봤어요. 셋 다 &quot;unable to fetch&quot;(가져올 수 없음)라고 나왔어요. 클로드가 고장 난 것도, 내 설정이 틀린 것도 아니에요.
      </p>

      <h2>블로그 글을 읽히는 방법</h2>
      <ol>
        <li>네이버에서 글을 열고 필요한 부분을 복사해요.</li>
        <li>클로드 대화창에 붙여넣고, 무엇을 원하는지 적어요.</li>
      </ol>
      <Say
        lines={[
          "이 글을 세 줄로 줄이고, 광고로 보이는 문장이 있으면 알려 줘.",
          "내가 쓴 블로그 글이야. 말투는 그대로 두고 맞춤법만 고쳐 줘.",
        ]}
      />
      <p>주소만 주면 클로드가 글을 못 읽고 제목으로 짐작해 답할 수 있어요. 글을 붙여넣었는지 꼭 확인하세요.</p>

      <h2>메일과 캘린더 연결 준비</h2>
      <p>
        {server("io.github.mrshinds/naver-mcp", "naver-mcp")}는 개인 개발자가 만든 무료 서버예요. 네이버가 만든 것이 아니에요. 네이버가 메일 앱에 열어 둔 방식으로 연결하고, 내 컴퓨터에서 실행돼요.
      </p>
      <ol>
        <li>
          PC 네이버 메일에서 <strong>환경설정 &gt; POP3/IMAP 설정 &gt; IMAP/SMTP 설정</strong>을 열고 <strong>사용함</strong>으로 바꿔요({out("https://help.naver.com/service/30029/bookmark/21344?lang=ko", "네이버 고객센터")}). 캘린더만 쓰면 건너뛰어요.
        </li>
        <li>
          <strong>네이버ID &gt; 보안설정 &gt; 2단계 인증 &gt; 관리</strong>를 열어요. 2단계 인증이 꺼져 있으면 먼저 켜요.
        </li>
        <li>
          <strong>애플리케이션 비밀번호 관리</strong>에서 종류를 고르거나 이름을 적고 <strong>생성하기</strong>를 눌러요. 비밀번호는 한 번만 보여 주니 바로 옮겨 적어요({out("https://help.naver.com/service/5640/contents/8584?lang=ko", "네이버 고객센터")}).
        </li>
      </ol>
      <p>네이버 로그인 비밀번호는 넣지 마세요. 새로 만든 비밀번호는 언제든 따로 지울 수 있어요.</p>

      <h2>클로드 앱에서 연결하기</h2>
      <p>컴퓨터에 설치한 클로드 앱이 필요해요.</p>
      <ol>
        <li>{out(MCPB, "naver-mcp 0.8.0 설치 파일")}을 받아 두 번 눌러요.</li>
        <li>
          클로드 앱이 열리면 <strong>설치</strong>를 눌러요.
        </li>
        <li>네이버 아이디와 위에서 만든 애플리케이션 비밀번호를 넣어요. 지도 칸은 비워 둬도 돼요.</li>
        <li>새 대화에서 &quot;연결 점검해 줘&quot;라고 말해요.</li>
      </ol>

      <h2>Claude Code에서 연결하기</h2>
      <Block>npx naver-mcp@0.8.0 setup</Block>
      <p>Node.js 20 이상이 필요해요. 묻는 대로 넣으면 Claude Code에 등록돼요. 비밀번호는 화면에 나오지 않아요.</p>

      <h2>이렇게 말해 보세요</h2>
      <Say
        lines={[
          "이번 주에 온 메일 중에서 답장해야 할 것만 골라 줘.",
          "이 메일에 정중하게 거절하는 답장을 써서 임시저장해 줘.",
          "금요일 저녁 7시에 치과 예약을 네이버 캘린더에 넣어 줘.",
        ]}
      />
      <p>메일 보내기, 메일 정리, 일정 삭제는 처음에 꺼져 있어요. 답장은 임시저장까지만 맡기고, 보내기는 직접 누르는 것이 안전해요.</p>

      <h2>회사에서 네이버웍스를 써요</h2>
      <p>
        네이버웍스는 공식 서버가 있어요. 메일, 캘린더, 드라이브, 할 일을 찾고 쓸 수 있어요. 회사 관리자가 먼저 켜야 해요({out("https://naver.worksmobile.com/blog/works-mcp/", "네이버웍스 안내")}).
      </p>
      <Block label="Claude Code">claude mcp add --scope user --transport http naverworks https://mcp.worksmobile.com/mcp</Block>

      <h2>블로그 자동 글쓰기가 안 되는 이유</h2>
      <p>
        네이버는 프로그램으로 블로그에 글을 올리는 기능(글쓰기 API)을 2020년 5월 6일에 끝냈어요. 광고 글이 많다는 이유였어요({out("https://newspim.com/news/view/20200413000737", "뉴스핌")}). 지금 공식으로 되는 방법은 못 찾았어요.
      </p>
      <p>글은 클로드와 함께 쓰고, 올리기는 네이버 블로그에서 직접 하세요. 네이버 아이디와 비밀번호를 달라는 자동화 프로그램은 쓰지 마세요.</p>

      <h2>연결이 안 될 때</h2>
      <Fails
        rows={[
          ["메일 로그인이 안 돼요", "네이버 비밀번호가 아니라 애플리케이션 비밀번호를 넣었는지 보세요."],
          ["캘린더는 되는데 메일만 안 돼요", "네이버 메일에서 IMAP/SMTP 사용이 켜져 있는지 보세요."],
          ["잘 되다가 갑자기 안 돼요", "2단계 인증을 끄면 애플리케이션 비밀번호도 모두 지워져요. 다시 켜고 새로 만드세요."],
          ["오래된 메일이 안 나와요", "편지함마다 최근 1,000통까지만 나와요. 그 전 메일은 네이버 메일에서 찾으세요."],
          ["휴대폰에서 안 돼요", "서버를 설치한 컴퓨터에서 클로드 앱이 켜져 있어야 해요."],
        ]}
      />

      <h2>알아 둘 것</h2>
      <ul>
        <li>메일을 물어보면 그 메일 내용이 클로드로 가요. 다른 사람의 개인정보가 있는 메일은 조심하세요.</li>
        <li>naver-mcp는 네이버 계정에 실제로 연결해 보지 않았어요. 순서는 만든 사람과 네이버 고객센터의 안내를 따랐어요.</li>
        <li>
          DuoM이 코드를 읽은 버전은 0.8.0이에요. 12월 31일에 0.8.1이 나왔지만 아직 읽지 않아서 0.8.0을 적었어요.
        </li>
        <li>
          네이버 검색 결과를 가져오는 서버는 {to("/ko/guides/korea-mcp", "네이버 약관 이야기")}를 먼저 보세요.
        </li>
      </ul>
      <p>
        카카오톡은 {to("/ko/guides/claude-kakaotalk", "카카오톡 연결하는 법")}에 있어요.
      </p>
    </>
  ),
};

// Read on 2026-12-31: support.claude.com/en and /ko/articles/10166901 (Google Workspace connectors), claude.com/connectors (the six links),
// code.claude.com/docs/en/mcp (claude.ai connectors) and Google's reference for search_files (folders). Claude Code listed Gmail and Google Drive as
// connected that day; the errors and the steps in the Claude app come from the help pages and were not tried.
const DIR = (id: string, text: string) => out(`https://claude.ai/directory/${id}`, text);
const google: Guide = {
  slug: "claude-google",
  title: "클로드에 구글 드라이브, 캘린더 연결하는 법과 연결 오류 해결",
  description: "클로드에 구글 드라이브, 캘린더, 지메일, 시트를 연결하는 방법이에요. 되는 것과 안 되는 것, 연결 오류가 날 때 순서대로 할 일을 적었어요.",
  updated: "2026년 12월 31일",
  body: (
    <>
      <p>
        구글 드라이브, 캘린더, 지메일은 클로드에 공식 커넥터가 있어요. 설치할 것은 없고, 구글 로그인만 하면 돼요. 무료 요금제에서도 쓸 수 있어요.
      </p>
      <Table
        head={["하고 싶은 일", "켤 커넥터"]}
        rows={[
          ["드라이브 파일 찾기, 읽기, 올리기", DIR("b89f7865-a755-4f86-8062-c3bd651740ce", "Google Drive")],
          ["일정 보기, 넣기, 바꾸기", DIR("2a838eaa-f7b4-4bc2-bd47-c326f3c813c5", "Google Calendar")],
          ["메일 찾기, 답장 쓰기", DIR("2701e52f-b826-4aaf-8b25-11f2a97c98b0", "Gmail")],
          ["시트 만들기, 고치기", DIR("2002bd7b-2b05-4653-bb9e-401718270906", "Google Sheets")],
          ["문서 만들기, 고치기", DIR("7259add7-b6de-4783-a026-dd470c6db680", "Google Docs")],
          ["슬라이드 만들기, 고치기", DIR("71b27aee-cf68-4f99-8c3f-d1dab203c202", "Google Slides")],
        ]}
      />

      <h2>연결하기</h2>
      <ol>
        <li>위 표에서 쓸 커넥터를 눌러요.</li>
        <li>
          클로드 화면에서 <strong>연결</strong>을 눌러요.
        </li>
        <li>구글 계정을 고르고, 보여 주는 권한을 읽은 다음 허용해요.</li>
        <li>
          새 대화에서 <strong>+</strong> &gt; <strong>커넥터</strong>를 열고 켜져 있는지 확인해요.
        </li>
      </ol>
      <p>드라이브와 시트는 서로 다른 커넥터예요. 시트를 고치려면 시트 커넥터도 켜야 해요.</p>

      <h2>이렇게 말해 보세요</h2>
      <Say
        lines={[
          "구글 드라이브의 '2027 계획' 폴더에서 예산이 적힌 파일을 찾아 줘.",
          "이번 주 구글 캘린더를 보고 두 시간 비는 때를 알려 줘.",
          "금요일 저녁 7시에 치과 예약을 구글 캘린더에 넣어 줘.",
          "이 표를 구글 시트로 만들어 줘.",
        ]}
      />
      <p>&quot;구글 시트로&quot;, &quot;구글 문서로&quot;라고 말하세요. 그냥 &quot;문서로&quot;라고 하면 내려받는 파일을 만들어요.</p>

      <h2>연결 오류가 날 때</h2>
      <p>&quot;Google Drive 계정으로 다시 연결해야 할 수 있습니다&quot;가 나오면 연결을 끊고 다시 해요.</p>
      <ol>
        <li>
          {out("https://claude.ai/customize/connectors", "클로드의 커넥터 화면")}에서 구글 커넥터를 눌러요.
        </li>
        <li>
          <strong>연결 해제</strong>를 누르고, 확인 창에서 한 번 더 눌러요.
        </li>
        <li>대화에서 드라이브나 캘린더를 다시 물어보고, 구글 로그인을 해요.</li>
      </ol>
      <p>그래도 안 되면 구글 쪽 연결도 지워요.</p>
      <ol>
        <li>{out("https://myaccount.google.com/connections", "구글 계정의 연결 화면")}에서 Claude를 찾아요.</li>
        <li>
          <strong>모든 연결 삭제</strong>를 누르고 처음부터 다시 연결해요.
        </li>
      </ol>
      <p>구글 계정으로 클로드에 로그인한다면 로그인용 Claude 항목이 따로 있어요. 그것은 지우지 마세요.</p>

      <h2>회사나 학교 계정에서 막힐 때</h2>
      <p>
        &quot;Google Drive 연결을 완료하지 못했습니다&quot;, &quot;액세스 차단됨&quot;, <code>access_not_configured</code>가 나오면 구글 계정 관리자가 막아 둔 것일 수 있어요. 내가 다시 연결해도 안 풀려요. 관리자에게 이 순서를 보내세요.
      </p>
      <ol>
        <li>{out("https://admin.google.com", "구글 관리 콘솔")}을 열어요.</li>
        <li>
          <strong>보안 &gt; 액세스 및 데이터 제어 &gt; API 제어 &gt; 타사 앱 액세스 관리</strong>로 가요.
        </li>
        <li>
          앱 추가에서 Claude를 찾아 <strong>신뢰할 수 있음</strong>으로 바꿔요. 15분쯤 뒤에 다시 연결해요.
        </li>
      </ol>
      <p>클로드 계정이 Team이나 Enterprise라면 클로드 관리자도 커넥터를 켜야 해요.</p>

      <h2>연결했는데 안 되는 것</h2>
      <Fails
        rows={[
          ["드라이브 정리를 못 해요", "클로드는 자기가 만든 파일만 옮기고, 지우고, 공유할 수 있어요. 원래 있던 파일은 드라이브에서 직접 옮기세요."],
          ["문서 안의 그림을 못 봐요", "드라이브 문서에서는 글자만 읽어요. 그림이 중요하면 그림을 대화창에 따로 올리세요."],
          ["고친 내용이 안 보여요", "대화에 붙인 문서는 그때의 복사본이에요. 다시 붙이거나 \"드라이브에서 지금 내용을 읽어 줘\"라고 하세요."],
          ["메일 첨부 파일을 못 열어요", "약 12MB가 넘으면 못 열어요. 내려받아서 대화창에 올리세요."],
          ["슬라이드에 차트를 못 넣어요", "아직 안 되는 기능이에요."],
          [
            "연결했는데 쓰지를 않아요",
            <>
              대화창의 <strong>+</strong> &gt; <strong>커넥터</strong>에서 켜고, 질문에 &quot;구글 드라이브에서&quot;라고 넣어 보세요.
            </>,
          ],
        ]}
      />

      <h2>Claude Code에서 쓰기</h2>
      <p>
        클로드 앱에서 연결한 구글 커넥터는 같은 계정으로 로그인한 Claude Code에도 나와요. <code>/mcp</code>를 열면 이름 앞에 claude.ai가 붙어 있어요. 따로 설치할 필요는 없어요.
      </p>
      <p>
        2026년 12월 31일에 확인했을 때 <code>claude.ai Gmail</code>과 <code>claude.ai Google Drive</code>가 연결됨으로 나왔어요.
      </p>

      <h2>알아 둘 것</h2>
      <ul>
        <li>클로드가 보내기, 지우기, 공유를 하기 전에는 보통 허락을 물어봐요. 자동(Auto) 모드에서는 안 물어볼 수 있어요. 메일을 연결했다면 직접 확인하는 모드로 쓰세요.</li>
        <li>클로드가 읽은 메일과 파일 내용은 그 대화에 함께 저장돼요. 대화를 지우면 같이 지워져요.</li>
        <li>Anthropic은 커넥터로 가져온 데이터를 학습에 쓰지 않는다고 안내해요. 다만 학습을 허용해 두었다면, 직접 붙여넣은 내용과 클로드의 답은 쓰일 수 있어요.</li>
        <li>메일과 파일 안에 클로드를 속이는 글이 숨어 있을 수 있어요. 모르는 사람이 보낸 것을 읽힐 때는 무엇을 하려는지 보고 허락하세요.</li>
      </ul>
      <p>
        여기 적은 내용은 {out("https://support.claude.com/ko/articles/10166901", "Anthropic의 구글 커넥터 안내")}에서 확인했어요. 오류를 하나씩 일으켜 보지는 않았어요. 다른 연결은 {to("/ko/connectors", "클로드 커넥터 추천")}에 있어요.
      </p>
    </>
  ),
};

// Read on 2026-12-31: support.google.com/youtube/answer/15930243 (transcripts) and 14110396 (Ask YouTube, South Korea and Korean are on its lists),
// YouTube's terms for Korea, support.claude.com/en/articles/8241126 (file types). In Claude Code (Haiku 5.5) that day: a link to a video gave the title only,
// and a made-up five-minute transcript was summarized with every time and amount right. No transcript server was tried.
const youtube: Guide = {
  slug: "claude-youtube",
  title: "클로드로 유튜브 영상 요약하는 법: 링크만으로는 안 되는 이유",
  description: "클로드에 유튜브 링크를 넣으면 왜 요약이 안 되는지 직접 확인했어요. 스크립트를 복사해 요약하는 방법과 바로 쓸 수 있는 요청 문장을 적었어요.",
  updated: "2026년 12월 31일",
  body: (
    <>
      <p>
        링크만 넣으면 클로드는 영상을 보지도 듣지도 못해요. 영상의 스크립트를 복사해서 붙여넣으면 요약할 수 있어요. 설치할 것은 없어요.
      </p>
      <Table
        head={["하고 싶은 일", "방법"]}
        rows={[
          ["영상 요약, 정리", "스크립트를 복사해서 클로드에 붙여넣기"],
          ["보면서 바로 물어보기", "유튜브의 질문하기 버튼"],
          ["화면에 나온 것 물어보기", "그 장면을 캡처해서 클로드에 올리기"],
          ["영상 파일을 통째로 올리기", "클로드의 지원 파일 목록에 영상은 없어요"],
        ]}
      />

      <h2>링크만으로 안 되는 이유</h2>
      <p>
        2026년 12월 31일에 Claude Code에 유튜브 링크를 주고 요약해 달라고 했어요. 클로드가 읽은 것은 제목뿐이었어요. 설명과 자막은 받지 못했고, 짐작한 요약은 하지 않겠다고 답했어요.
      </p>
      <p>
        링크만 줬는데 그럴듯한 요약이 나오면 제목을 보고 지어낸 것일 수 있어요. &quot;영상의 말을 실제로 읽었어?&quot;라고 물어보세요.
      </p>

      <h2>스크립트로 요약하기</h2>
      <ol>
        <li>
          컴퓨터에서 유튜브 영상을 열고, 아래 설명에서 <strong>더보기</strong>를 눌러요.
        </li>
        <li>
          <strong>스크립트 표시</strong>를 눌러요({out("https://support.google.com/youtube/answer/15930243?hl=ko", "유튜브 고객센터")}).
        </li>
        <li>나온 글을 처음부터 끝까지 선택해서 복사해요. 시간 숫자도 함께 복사하세요.</li>
        <li>클로드 대화창에 붙여넣고, 아래 문장 중 하나를 적어요.</li>
      </ol>

      <h2>이렇게 말해 보세요</h2>
      <Say
        lines={[
          "이 영상을 세 줄로 요약해 줘. 스크립트에 없는 말은 넣지 마.",
          "따라 할 순서를 시간과 함께 표로 정리해 줘.",
          "이 강의에서 시험에 나올 만한 내용을 문제 다섯 개로 만들어 줘. 답 옆에 시간을 적어 줘.",
          "영어 영상이야. 한국어로 요약하고, 중요한 말은 원문도 같이 보여 줘.",
        ]}
      />
      <p>
        시간을 같이 적어 달라고 하면 영상에서 바로 확인할 수 있어요. 빵 만드는 영상의 스크립트를 지어내 물어봤더니, 재료의 양과 시간 열 곳을 모두 맞게 정리했어요.
      </p>

      <h2>보면서 바로 물어보기</h2>
      <p>
        유튜브에도 AI가 있어요. 영상 아래의 <strong>질문하기</strong>를 누르고 &quot;이 동영상을 요약해 줘&quot;라고 하면 돼요. 한국어와 한국에서 쓸 수 있고, 로그인한 만 13세 이상만 쓸 수 있어요. 버튼이 없는 영상도 있어요({out("https://support.google.com/youtube/answer/14110396?hl=ko", "유튜브 고객센터")}).
      </p>
      <p>짧게 확인할 때는 이 버튼이 빠르고, 여러 영상을 비교하거나 글로 다시 쓸 때는 클로드가 편해요.</p>

      <h2>유튜브 요약 MCP와 스킬을 쓰기 전에</h2>
      <p>
        링크만 주면 자막을 자동으로 가져오는 MCP 서버와 스킬이 많아요. 그런데 유튜브 약관은 허락 없이 &quot;자동화된 수단(로봇, 봇넷 또는 스크래퍼 등)을 사용해 서비스에 액세스하면 안 됩니다&quot;라고 적고 있어요({out("https://www.youtube.com/static?template=terms&hl=ko&gl=KR", "유튜브 약관")}). 영상을 내려받는 것도 허락이 필요해요.
      </p>
      <p>그래서 이 글에서는 특정 서버를 권하지 않아요. 써 보려면 이 세 가지를 먼저 보세요.</p>
      <ul>
        <li>자막을 유튜브의 공식 API로 가져오는지, 화면을 긁어 오는지</li>
        <li>내 유튜브 계정의 로그인이나 쿠키를 달라고 하는지. 달라고 하면 쓰지 마세요.</li>
        <li>{to("/ko/?type=mcp&q=youtube", "DuoM에서 찾은 유튜브 서버")}의 위험 신호</li>
      </ul>

      <h2>안 될 때</h2>
      <Fails
        rows={[
          ["스크립트 표시가 없어요", "자막이 있는 영상만 나와요. 유튜브의 질문하기 버튼이 있는지 보세요."],
          ["요약이 엉뚱해요", "자동으로 만든 자막은 이름과 숫자가 틀릴 때가 많아요. 중요한 숫자는 적힌 시간으로 가서 확인하세요."],
          ["너무 길어서 안 들어가요", "스크립트를 메모장에 붙여 TXT 파일로 저장하고, 그 파일을 올리세요."],
          ["그래프나 화면 설명이 빠져요", "스크립트에는 말만 있어요. 그 장면을 캡처해서 같이 올리세요."],
        ]}
      />

      <h2>알아 둘 것</h2>
      <ul>
        <li>요약은 혼자 볼 때 쓰세요. 남의 영상 내용을 그대로 블로그나 영상으로 올리면 저작권 문제가 될 수 있어요.</li>
        <li>한 번만 볼 영상이라면 MCP를 설치할 필요가 없어요. 붙여넣기가 가장 간단해요.</li>
      </ul>
      <p>
        파일을 읽히는 방법은 {to("/ko/guides/claude-hwp", "클로드로 한글 파일 읽는 법")}, 구글 연결은 {to("/ko/guides/claude-google", "구글 드라이브, 캘린더 연결하는 법")}에 있어요.
      </p>
    </>
  ),
};

// The add-in for Excel, PowerPoint and Word is one product, so its errors are the same.
const ADDIN = (app: "엑셀" | "파워포인트"): [string, ReactNode][] => [
  [
    "이 추가 기능을 사용할 권한이 없다고 나와요",
    <>
      회사 계정이면 관리자가 막아 둔 것일 수 있어요. 개인 계정에서도 2026년 6월에 같은 오류가 있었고, {app}에서 로그아웃하고 설치한 다음 다시 로그인하라는 답이 있어요({out("https://learn.microsoft.com/en-us/answers/questions/5907996/claude-plugin", "Microsoft 질문 게시판")}). 그래도 안 되면 웹 {app}에서 해 보세요.
    </>,
  ],
  [`${app}에 Claude가 안 보여요`, `설치할 때와 ${app}에 로그인한 Microsoft 계정이 같은지 보세요. ${app} 창을 모두 닫았다가 다시 여세요.`],
  ["로그인했는데 쓸 수 없어요", "무료 요금제면 추가 기능은 안 돼요. 대화창에 파일을 올리세요."],
  [
    "지난 대화가 사라졌어요",
    <>
      2026년 9월과 10월의 Windows용 Microsoft 365 업데이트 뒤에 생긴 문제예요. {out("https://claude.com/docs/office-agents/data-storage#chat-history-and-skills-missing-after-a-microsoft-365-update-on-windows", "클로드의 해결 안내")}를 보세요.
    </>,
  ],
  ["회사에서 설치가 안 돼요", "Microsoft 365 관리자가 Office 스토어를 허용하거나 직접 배포해야 해요."],
];

// Read on 2026-12-31 at support.claude.com (Claude for Excel, creating and uploading files, Claude Sheets), Microsoft Q&A 5907996
// and the README of excel-mcp-server 2.6.6 (not run here). The sums were tried with made-up rows in Claude Code: Haiku three times, Sonnet once.
const excel: Guide = {
  slug: "claude-excel",
  title: "클로드로 엑셀 다루는 법: 파일 올리기, 추가 기능 설치, 오류 해결",
  description: "클로드에 엑셀 파일을 올려 정리하는 방법과 엑셀 안에 클로드 추가 기능을 설치하는 방법이에요. 추가 기능 오류가 날 때 볼 것도 적었어요.",
  updated: "2026년 12월 31일",
  servers: ["io.github.haris-musa/excel-mcp-server"],
  body: (
    <>
      <p>
        무료 요금제라면 클로드 대화창에 엑셀 파일을 올리세요. 유료 요금제라면 엑셀 안에서 바로 쓰는 추가 기능도 설치할 수 있어요.
      </p>
      <Table
        head={["하고 싶은 일", "방법", "요금제"]}
        rows={[
          ["파일 정리, 새 엑셀 만들기", "대화창에 파일 올리기", "무료부터"],
          ["엑셀을 열어 둔 채로 고치기", "엑셀 추가 기능", "Pro부터"],
          ["내 컴퓨터 폴더의 파일을 바로 고치기", "엑셀 MCP 서버", "무료부터"],
        ]}
      />

      <h2>파일을 올려서 쓰기</h2>
      <ol>
        <li>
          대화창의 <strong>+</strong>를 누르고 엑셀 파일(<code>.xlsx</code>)을 골라요. 대화창에 끌어다 놓아도 돼요.
        </li>
        <li>무엇을 원하는지 적어요. 열 이름을 같이 적으면 덜 헷갈려요.</li>
        <li>&quot;엑셀 파일로 만들어 줘&quot;라고 하면 수식이 든 파일을 내려받을 수 있어요.</li>
      </ol>
      <p>
        파일 하나는 500MB, 한 대화에는 20개까지예요({out("https://support.claude.com/en/articles/8241126-upload-files-to-claude", "클로드 고객센터")}). 회사 계정은 더 작을 수 있어요. 휴대폰 앱에서도 돼요.
      </p>

      <h2>엑셀에 추가 기능 설치하기</h2>
      <p>Pro, Max, Team, Enterprise 요금제에서 돼요. 무료 요금제에서는 안 돼요.</p>
      <ol>
        <li>
          {out("https://marketplace.microsoft.com/en-us/product/office/WA200010725?tab=Overview", "Microsoft의 Claude for Microsoft 365 페이지")}를 열고 <strong>Get it now</strong>를 눌러요.
        </li>
        <li>
          엑셀을 열고 추가 기능에서 Claude를 켜요. Windows는 <strong>홈 &gt; 추가 기능</strong>, Mac은 <strong>도구 &gt; 추가 기능</strong>이에요.
        </li>
        <li>옆에 열린 창에서 클로드 계정으로 로그인해요.</li>
      </ol>
      <Table
        head={["엑셀", "추가 기능"]}
        rows={[
          ["웹 엑셀", "돼요"],
          ["Windows, Microsoft 365 구독", "돼요. 빌드 16.0.13127.20296 이상"],
          ["Mac", "돼요. 엑셀 16.46 이상, macOS 13.3 이상"],
          ["한 번 사서 쓰는 엑셀 2016, 2019", "안 돼요. 웹 엑셀을 쓰세요."],
          ["iPad, 안드로이드", "안 돼요"],
        ]}
      />
      <p>
        매크로(VBA)와 가상 분석의 데이터 표는 다루지 못해요({out("https://support.claude.com/en/articles/12650343-use-claude-for-excel", "클로드 고객센터")}).
      </p>

      <h2>이렇게 말해 보세요</h2>
      <Say
        lines={[
          "월별, 분류별 합계를 표로 만들어 줘. 같은 줄이 두 번 들어간 것은 빼고 따로 알려 줘.",
          "숫자로 적지 말고 수식으로 넣어 줘. 나중에 금액을 고치면 합계도 바뀌어야 해.",
          "D열에 글자로 저장된 금액이 있으면 숫자로 바꾸고, 바꾼 칸을 알려 줘.",
          "요약 시트에 #REF! 오류가 나는 이유를 찾아 줘. 고치기 전에 먼저 설명해 줘.",
        ]}
      />
      <p>
        2026년 12월 31일에 지어낸 가계부 61줄을 Claude Code에 붙여넣고 첫 번째 문장처럼 네 번 부탁했어요. &quot;72,700원&quot;처럼 글자로 된 금액, 겹친 줄, 빈 금액을 섞었는데 네 번 모두 합계가 맞았어요. 줄이 많은 파일은 틀릴 수 있으니 전체 합계는 엑셀에서 한 번 더 확인하세요.
      </p>

      <h2>추가 기능 오류가 날 때</h2>
      <Fails rows={ADDIN("엑셀")} />

      <h2>파일을 올릴 때 안 되면</h2>
      <Fails
        rows={[
          [
            "엑셀 파일이 안 올라가요",
            <>
              <strong>설정(Settings) &gt; Capabilities</strong>에서 <strong>Code execution and file creation</strong>을 켜세요. 새 화면에서는 이름이 <strong>Create and edit files</strong>예요.
            </>,
          ],
          ["옛날 .xls 파일이에요", "엑셀에서 다른 이름으로 저장을 누르고 .xlsx로 바꿔서 올리세요."],
          ["합계가 너무 적게 나와요", "금액이 글자로 저장된 칸은 엑셀의 SUM이 빼고 더해요. 숫자로 바꿔 달라고 하세요."],
          ["표 안의 그림을 못 읽어요", "엑셀 파일에서는 글자만 읽어요. 그림은 캡처해서 따로 올리세요."],
        ]}
      />

      <h2>엑셀 MCP 서버로 연결하기</h2>
      <p>
        파일을 올리고 내려받는 일이 번거로울 만큼 자주 쓸 때만 필요해요. {server("io.github.haris-musa/excel-mcp-server", "excel-mcp-server")}는 엑셀이 없어도 내 컴퓨터의 파일을 읽고 고쳐요. 만든 곳은 Microsoft나 Anthropic이 아니에요.
      </p>
      <Uv />
      <Desktop
        config={`{
  "mcpServers": {
    "excel": {
      "command": "uvx",
      "args": ["excel-mcp-server", "stdio", "--allow-dir", "C:/Users/내이름/Documents/클로드엑셀"]
    }
  }
}`}
      >
        <p>
          <code>--allow-dir</code> 뒤에는 클로드에게 보여 줄 폴더 하나만 적으세요. 이 부분을 빼면 컴퓨터의 모든 엑셀 파일을 열 수 있어요. 이 서버는 설명서를 읽고 적었고, 직접 돌려 보지는 않았어요.
        </p>
        <Fails rows={[NO_UVX]} />
      </Desktop>

      <h2>알아 둘 것</h2>
      <ul>
        <li>원본은 복사해 두고, 복사본으로 하세요.</li>
        <li>남이 보낸 엑셀 파일은 조심하세요. 숨은 글로 클로드에게 다른 일을 시킬 수 있다고 Anthropic도 경고해요. 클로드가 확인을 물으면 읽고 누르세요.</li>
        <li>주민등록번호, 계좌번호, 고객 연락처가 든 열은 지우고 올리세요. 회사 파일은 회사 규칙을 먼저 확인하세요.</li>
      </ul>
      <p>
        구글 시트를 쓴다면 {to("/ko/guides/claude-google", "클로드에 구글 드라이브 연결하는 법")}, 한글 파일은 {to("/ko/guides/claude-hwp", "클로드로 한글 파일 읽는 법")}을 보세요.
      </p>
    </>
  ),
};

// Read on 2026-12-31 at canva.dev/docs/apps/mcp (tools and plans, access, troubleshooting, design edit) and in search excerpts of canva.com/help,
// whose pages refuse automated reads. Claude Code was only taken as far as "Needs authentication": there was no Canva account to sign in with.
const canva: Guide = {
  slug: "claude-canva",
  title: "클로드 캔바 연동 방법: PPT, 카드뉴스 만들기와 연동 안 될 때",
  description: "클로드에 캔바를 연결해 PPT와 카드뉴스를 만드는 방법이에요. 무료로 되는 것, 바로 쓸 수 있는 요청 문장, 연동이 안 될 때 볼 것을 적었어요.",
  updated: "2026년 12월 31일",
  servers: ["com.canva.mcp/mcp"],
  body: (
    <>
      <p>
        캔바를 연결하면 클로드에게 말로 부탁해서 PPT, 카드뉴스, 포스터를 만들 수 있어요. 결과는 내 캔바에 저장되고, 캔바에서 이어서 고칠 수 있어요. 클로드와 캔바 모두 무료 요금제에서 돼요.
      </p>

      <h2>클로드 앱에서 연결하기</h2>
      <Listed id="eb9240f2-e1c1-43c1-828f-0fda40c22e4c" name="Canva" ko="캔바" />

      <h2>무료로 되는 것</h2>
      <Table
        head={["하고 싶은 일", "캔바 요금제"]}
        rows={[
          ["새 디자인 만들기, 내 디자인 찾기와 고치기", "무료"],
          ["PDF, PNG, JPG, PPTX로 내보내기", "무료"],
          ["이미지 만들기, 배경 지우기", "무료"],
          ["다른 크기로 바꾸기", "Pro부터"],
          ["브랜드 키트, 브랜드 템플릿, 자동 채우기", "Pro부터"],
        ]}
      />
      <p>
        디자인과 이미지를 만들면 캔바의 AI 사용량이 줄어요. 무료로 내보내면 화질은 기본이고, 유료 요소가 들어 있으면 내보내기가 안 될 수 있어요({out("https://www.canva.dev/docs/apps/mcp/tools/", "캔바의 기능별 요금제")}).
      </p>

      <h2>이렇게 말해 보세요</h2>
      <Say
        lines={[
          "캔바로 발표 자료 8장을 만들어 줘. 주제는 우리 동네 분리수거이고, 한 장에 글은 세 줄까지만 넣어 줘.",
          "캔바로 인스타그램 카드뉴스를 만들어 줘. 첫 장은 제목만, 다음 다섯 장은 한 장에 한 가지씩 넣어 줘.",
          "캔바에서 '여름 할인' 포스터를 찾아서 날짜를 8월 15일로 바꿔 줘. 저장하기 전에 먼저 보여 줘.",
          "방금 만든 디자인을 PPTX로 내보내 줘.",
        ]}
      />
      <p>
        장수, 한 장에 들어갈 글의 양, 색을 같이 적으세요. 글이 길면 클로드와 내용을 먼저 정하고, 그다음에 &quot;이 내용으로 캔바에 만들어 줘&quot;라고 하는 편이 고칠 것이 적어요.
      </p>

      <h2>캔바 없이 PPT만 필요하면</h2>
      <p>
        클로드는 연결 없이도 PPT 파일을 만들어요. &quot;PPT 파일로 만들어 줘&quot;라고 하면 내려받을 수 있어요. 디자인을 캔바에서 계속 고칠 생각이 없다면 이쪽이 간단해요. 자세한 방법은 {to("/ko/guides/claude-ppt", "클로드로 PPT 만들기")}에 있어요.
      </p>

      <h2>Claude Code에서 연결하기</h2>
      <Block>claude mcp add --transport http canva https://mcp.canva.com/mcp</Block>
      <p>
        Claude Code를 새로 열고 <code>/mcp</code>에서 canva를 골라 로그인해요. 2026년 12월 31일에 로그인하라는 안내가 나오는 것까지 확인했고, 로그인은 해 보지 않았어요.
      </p>

      <h2>연동이 안 될 때</h2>
      <Fails
        rows={[
          [
            "연결했는데 캔바를 쓰지 않아요",
            <>
              새 대화를 열고 <strong>+</strong> &gt; <strong>Connectors</strong>에서 Canva를 켜세요. 질문에 &quot;캔바로&quot;라고 넣으세요.
            </>,
          ],
          [
            "되다가 갑자기 안 돼요",
            <>
              {out("https://claude.ai/customize/connectors", "클로드의 커넥터 화면")}에서 Canva 연결을 해제하고 다시 연결하세요.
            </>,
          ],
          ["내 디자인을 못 찾아요", "다른 캔바 계정으로 로그인했을 수 있어요. 연결을 해제하고, 디자인이 있는 계정으로 다시 로그인하세요."],
          ["크기 바꾸기나 브랜드 키트가 안 돼요", "캔바 Pro부터 되는 기능이에요. 무료라면 원하는 크기를 말하고 새로 만들어 달라고 하세요."],
          ["내보내기가 안 돼요", "유료 사진이나 글꼴이 들어 있는지 캔바에서 열어 보고, 무료 요소로 바꾸세요."],
          ["만드는 데 오래 걸려요", "디자인을 새로 만드는 일은 1분 가까이 걸릴 수 있어요. 실패하면 장수를 줄여 보세요."],
          ["학교나 회사 캔바예요", "캔바 관리자가 AI 커넥터를 켜야 해요. 회사 클로드 계정은 클로드 관리자도 커넥터를 켜야 해요."],
        ]}
      />

      <h2>알아 둘 것</h2>
      <ul>
        <li>연결하면 클로드가 내 캔바 디자인을 찾고 고칠 수 있어요. 중요한 디자인은 복사본을 만들고, 그 복사본을 고쳐 달라고 하세요.</li>
        <li>한글이 깨지거나 줄이 어색한 곳은 캔바에서 열어 확인하세요.</li>
        <li>이 글은 캔바의 설명서를 읽고 적었고, 캔바에 로그인해서 만들어 보지는 않았어요.</li>
      </ul>
      <More name="com.canva.mcp/mcp" title="캔바 커넥터" />
    </>
  ),
};

// Read on 2026-12-31 at support.claude.com (creating files, artifacts, skills, Google Workspace) and claude.com/docs (PowerPoint, Cowork).
// Tried that day in Claude Code with Haiku: the plain request three times, the one with rules three times, and one .pptx file with pptxgenjs.
// The file's text and font were read from the file; there was no PowerPoint to look at the slides.
const ppt: Guide = {
  slug: "claude-ppt",
  make: true,
  title: "클로드로 PPT 만들기: 무료로 하는 법과 바로 쓰는 프롬프트",
  description: "클로드로 PPT 파일을 무료로 만드는 방법과 복사해서 쓰는 프롬프트예요. 파워포인트 추가 기능 설치와 오류 해결도 적었어요.",
  updated: "2026년 12월 31일",
  body: (
    <>
      <p>
        무료 요금제에서도 PPT를 만들 수 있어요. 대화창에 &quot;PPT 파일로 만들어 줘&quot;라고 적으면 내려받는 파일이 나와요. 설치할 것은 없어요.
      </p>
      <Table
        head={["하고 싶은 일", "방법", "요금제"]}
        rows={[
          ["PPT 파일 받기", "\"PPT 파일로 만들어 줘\"라고 하기", "무료부터"],
          ["클로드에서 고치고 바로 발표하기", "Claude Slides", "무료부터"],
          ["이미 있는 PPT나 회사 양식 고치기", "파워포인트 추가 기능", "Pro부터"],
          ["구글 슬라이드 고치기", "Claude for Google Workspace", "Pro부터"],
          ["캔바에서 디자인하기", to("/ko/guides/claude-canva", "캔바 연결"), "무료부터"],
        ]}
      />

      <h2>복사해서 쓰는 프롬프트</h2>
      <Block>{`[주제]로 발표 자료 8장을 PPT 파일로 만들어 줘.
듣는 사람은 [아파트 주민]이고 발표 시간은 5분이야.
한 장에 글은 세 줄까지, 한 줄은 25자까지만 넣어 줘.
제목은 그 장에서 할 말을 한 문장으로 적어 줘.
글꼴은 맑은 고딕, 화면 비율은 16:9로 해 줘.
내가 주지 않은 숫자나 통계는 넣지 말고, 필요한 곳에 [확인 필요]라고 적어 줘.`}</Block>
      <p>[ ] 안을 내 내용으로 바꾸세요. 이미 쓴 글이나 자료가 있으면 파일로 같이 올리세요.</p>

      <h2>마지막 줄을 꼭 넣어야 하는 이유</h2>
      <p>
        2026년 12월 31일에 &quot;우리 동네 분리수거&quot; 발표 자료를 여섯 번 부탁해 봤어요. 그냥 부탁한 세 번 중 한 번은 클로드가 알 수 없는 우리 동네 배출 시간을 &quot;오후 8시 ~ 다음 날 오전 7시&quot;라고 적었어요. 마지막 줄을 넣은 세 번은 모두 요일, 시간, 장소를 [확인 필요]로 비워 뒀어요.
      </p>
      <p>발표하기 전에 [확인 필요]를 찾아 직접 채우세요.</p>

      <h2>클로드 화면에서 만들고 발표하기</h2>
      <ol>
        <li>
          클로드에서 <strong>Artifacts</strong> 탭을 열고 <strong>Slides</strong>를 눌러요. 대화창에서 &quot;슬라이드로 만들어 줘&quot;라고 해도 돼요.
        </li>
        <li>만들 내용을 적어요. 나온 슬라이드는 직접 고치거나 말로 고칠 수 있어요.</li>
        <li>
          <strong>Share &gt; Export</strong>에서 PowerPoint나 PDF로 내보내요({out("https://support.claude.com/en/articles/17153992-what-are-artifacts-and-how-do-i-use-them", "클로드 고객센터")}).
        </li>
      </ol>
      <p>Claude Design은 화면 시안이나 한 장짜리 그림을 만드는 기능이에요. 발표 자료는 Slides를 쓰세요.</p>

      <h2>파워포인트에 추가 기능 설치하기</h2>
      <p>Pro, Max, Team, Enterprise 요금제에서 돼요. 회사 양식의 글꼴과 색을 읽고 그대로 맞춰 줘요.</p>
      <ol>
        <li>
          {out("https://marketplace.microsoft.com/en-us/product/office/WA200010725?tab=Overview", "Microsoft의 Claude for Microsoft 365 페이지")}를 열고 <strong>Get it now</strong>를 눌러요.
        </li>
        <li>
          파워포인트를 열고 추가 기능에서 Claude를 켜요. Windows는 <strong>홈 &gt; 추가 기능</strong>, Mac은 <strong>도구 &gt; 추가 기능</strong>이에요.
        </li>
        <li>클로드 계정으로 로그인해요.</li>
      </ol>
      <p>
        웹 파워포인트, Microsoft 365를 구독하는 Windows, Mac(16.46 이상)에서 돼요({out("https://claude.com/docs/office-agents/powerpoint", "클로드 설명서")}).
      </p>

      <h2>이렇게 고쳐 보세요</h2>
      <Say
        lines={[
          "3번 장에 글이 너무 많아. 두 장으로 나눠 줘.",
          "제목만 이어 읽어도 이야기가 되게 고쳐 줘.",
          "이 표를 막대그래프로 바꿔 줘. 숫자는 그대로 둬.",
          "발표할 때 읽을 말을 슬라이드 노트에 적어 줘. 한 장에 30초 분량으로.",
        ]}
      />
      <p>처음부터 다시 만들라고 하기보다 몇 번 장을 어떻게 고칠지 말하는 편이 빨라요.</p>

      <h2>추가 기능 오류가 날 때</h2>
      <Fails rows={ADDIN("파워포인트")} />

      <h2>PPT 파일이 이상할 때</h2>
      <Fails
        rows={[
          [
            "파일을 안 만들고 글만 써요",
            <>
              <strong>설정(Settings) &gt; Capabilities</strong>에서 <strong>Code execution and file creation</strong>을 켜고 &quot;내려받을 PPT 파일로&quot;라고 말하세요. 새 화면에서는 이름이 <strong>Create and edit files</strong>예요.
            </>,
          ],
          ["글꼴이 바뀌거나 줄이 밀려요", "발표할 컴퓨터에 없는 글꼴이면 다른 글꼴로 바뀌어요. 맑은 고딕처럼 그 컴퓨터에 있는 글꼴로 바꿔 달라고 하세요."],
          ["글자가 상자 밖으로 나와요", "그 장 번호를 말하고 글을 줄여 달라고 하세요. 화면을 캡처해서 보여 주면 더 잘 고쳐요."],
          ["디자인이 밋밋해요", "마음에 드는 PPT나 회사 양식을 올리고 \"이 양식으로 만들어 줘\"라고 하세요."],
          ["만들다가 멈춰요", "장수를 줄이세요. 네 장씩 나눠 만들고 합쳐 달라고 해도 돼요."],
        ]}
      />

      <h2>PPT 스킬을 따로 설치해야 하나요?</h2>
      <p>
        처음에는 필요 없어요. Anthropic이 만든 PPT 스킬이 클로드에 이미 들어 있고, 무료 요금제에서도 저절로 쓰여요({out("https://support.claude.com/en/articles/12512176-what-are-skills", "클로드 고객센터")}). 다른 사람이 만든 스킬은 내 컴퓨터에서 무엇을 하는지 보고 고르세요. {to("/ko/?type=skill&q=pptx", "DuoM에서 찾은 PPT 스킬")}에서 위험 신호를 볼 수 있어요.
      </p>

      <h2>알아 둘 것</h2>
      <ul>
        <li>숫자, 날짜, 사람 이름은 원래 자료와 하나씩 맞춰 보세요.</li>
        <li>발표할 컴퓨터에서 파일을 미리 열어 보세요. PowerPoint로 옮기면 모양이 달라질 수 있어요.</li>
        <li>파일도 하나 만들어 봤어요. 여덟 장이었고, 한 장에 글 세 줄과 맑은 고딕을 모두 지켰어요. PowerPoint가 없는 컴퓨터라 디자인은 보지 못했어요.</li>
      </ul>
      <p>
        표와 숫자는 {to("/ko/guides/claude-excel", "클로드로 엑셀 다루는 법")}을 보세요.
      </p>
    </>
  ),
};

// Read on 2026-12-31 at developers.facebook.com (Instagram platform overview, content publishing, automated data collection), Meta's news page on
// its ads connectors, buffer.com/mcp and pricing, developers.buffer.com (Claude), help.metricool.com (MCP FAQ) and metricool.com/pricing.
// Instagram's own help and terms, and Buffer's help on account types, only in search excerpts: those pages refuse automated reads.
// The insight numbers were made up and pasted into Claude Code with Haiku, three times plain and three times with rules. No account was connected.
const instagram: Guide = {
  slug: "claude-instagram",
  make: true,
  title: "클로드 인스타그램 연동 방법: 계정 분석, 카드뉴스, 예약 업로드",
  description: "클로드로 인스타그램 계정을 분석하고 카드뉴스와 릴스 대본을 만들고 예약 업로드까지 하는 방법이에요. 무료 한도와 계정이 제한될 수 있는 일도 적었어요.",
  updated: "2026년 12월 31일",
  body: (
    <>
      <p>
        클로드의 커넥터 목록에 인스타그램은 없어요. 분석과 글쓰기는 연결 없이 되고, 예약 업로드는 Buffer나 Metricool 같은 예약 서비스를 연결하면 돼요.
      </p>
      <Table
        head={["하고 싶은 일", "방법", "연결"]}
        rows={[
          ["내 계정 분석", "인사이트 화면 캡처나 숫자를 대화창에 넣기", "필요 없어요"],
          ["카드뉴스 글, 캡션, 릴스 대본", "대화창에서 부탁하기", "필요 없어요"],
          ["카드뉴스 그림", to("/ko/guides/claude-card-news", "클로드로 카드뉴스 만들기"), "필요 없어요"],
          ["예약 업로드", "예약 서비스 연결", "Buffer나 Metricool"],
          ["광고 관리", out("https://www.facebook.com/business/news/meta-ads-ai-connectors", "Meta 광고 AI 커넥터(베타)"), "광고 계정"],
        ]}
      />

      <h2>내 계정 분석하기</h2>
      <p>인스타그램 앱에서 게시물의 인사이트를 열고 화면을 캡처해 클로드에 올려요. 캡처는 숫자를 잘못 읽을 수 있으니, 중요한 숫자는 표로 옮겨 적으세요.</p>
      <Block>{`내 인스타그램 게시물 인사이트야. 형식별로 비교하고 다음 주에 올릴 것을 골라 줘.
표에 있는 숫자로만 말하고, 계산한 값은 식을 같이 적어 줘.
표로 알 수 없는 것(올릴 시간, 업계 평균, 팔로워 반응)은 짐작하지 말고 [확인 필요]라고 적어 줘.

게시물 | 형식 | 올린 요일과 시간 | 도달 | 좋아요 | 댓글 | 저장 | 공유
[내 숫자를 여기에 붙여 넣기]`}</Block>
      <p>
        2026년 12월 31일에 지어낸 게시물 6개로 여섯 번 시험했어요. 표에는 올린 시간이 없었어요. 그냥 부탁한 세 번은 모두 &quot;저녁 7시 반&quot; 같은 시간을 추천했고, 일반적인 추천이라는 말은 따로 덧붙였어요. 위 규칙을 넣은 세 번은 모두 시간을 [확인 필요]로 비워 뒀어요.
      </p>
      <p>게시물 몇 개로는 우연인지 알기 어려워요. 한 달 치를 모아서 넣으세요.</p>

      <h2>카드뉴스와 릴스 대본 만들기</h2>
      <Block label="카드뉴스">{`[원두 고르는 법]으로 인스타그램 카드뉴스 7장의 글을 써 줘.
보는 사람은 [집에서 커피를 처음 내리는 사람]이야.
첫 장은 15자 안팎의 제목만, 2~6장은 한 장에 한 가지씩 두 줄까지, 마지막 장은 저장할 만한 요약으로 해 줘.
내가 주지 않은 숫자나 통계는 넣지 말고, 필요한 곳에 [확인 필요]라고 적어 줘.
캡션도 세 줄로 써 줘.`}</Block>
      <Block label="릴스 대본">{`[라떼아트 하트 만들기]로 30초 릴스 대본을 써 줘.
초, 화면, 말, 자막을 표로 나눠 줘.
첫 3초에는 완성된 모습을 보여 줘.
휴대폰 하나로 찍을 수 있는 장면만 넣어 줘.`}</Block>
      <p>
        [ ] 안을 내 내용으로 바꾸세요. 그림까지 만들려면 캔바를 연결한 뒤 &quot;이 내용으로 캔바에 카드뉴스를 만들어 줘&quot;라고 하세요. 영상 파일까지 만드는 방법은 {to("/ko/guides/claude-reels", "클로드로 릴스 만들기")}에 있어요.
      </p>

      <h2>예약 업로드 연결하기</h2>
      <p>두 서비스 모두 인스타그램 게시물을 예약할 수 있고, 무료 요금제에서도 클로드에 연결돼요.</p>
      <Table
        head={["무료 요금제", "Buffer", "Metricool"]}
        rows={[
          ["연결할 수 있는 계정", "채널 3개", "브랜드 1개"],
          ["예약", "채널마다 10개까지", "한 달에 20개까지"],
          ["성과 보기", "최근 31일", "최근 30일"],
        ]}
      />
      <p>
        2026년 12월 31일 기준이에요. 지금 한도는 {out("https://buffer.com/pricing", "Buffer 요금제")}와 {out("https://metricool.com/pricing/", "Metricool 요금제")}에서 확인하세요.
      </p>
      <ol>
        <li>
          인스타그램이 개인 계정이면 앱의 <strong>설정 &gt; 계정 유형 및 도구</strong>에서 프로페셔널 계정(크리에이터나 비즈니스)으로 바꿔요.
        </li>
        <li>Buffer나 Metricool에 가입하고 거기에 인스타그램을 연결해요.</li>
        <li>
          클로드에서 {out("https://claude.ai/directory/9e536e6c-e8bf-42be-bea4-ef8e02c4d848", "Buffer 커넥터")}나 {out("https://claude.ai/directory/70ba6d62-7e98-4ef4-9073-d161d900a95f", "Metricool 커넥터")}를 열고 <strong>연결(Connect)</strong>을 눌러 로그인해요.
        </li>
        <li>
          새 대화에서 <strong>+</strong> &gt; <strong>Connectors</strong>를 열어 스위치가 켜져 있는지 확인해요.
        </li>
      </ol>
      <p>
        <strong>비공개 계정은 주의하세요.</strong> 프로페셔널 계정으로 바꾸면 공개 계정이 되고, 기다리던 팔로우 요청이 모두 자동으로 수락돼요({out("https://help.instagram.com/502981923235522", "인스타그램 도움말")}).
      </p>
      <Say
        lines={[
          "Buffer에 연결된 채널을 보여 줘.",
          "이 사진과 캡션을 Buffer에 초안으로 저장해 줘. 예약은 내가 확인한 다음에 해 줘.",
          "이번 주에 예약된 인스타그램 게시물을 날짜순으로 보여 줘.",
        ]}
      />
      <p>Claude Code는 터미널에 이 한 줄을 넣고, 새로 열어 <code>/mcp</code>에서 로그인해요.</p>
      <Block>claude mcp add --transport http buffer https://mcp.buffer.com/mcp</Block>

      <h2>계정이 제한될 수 있는 일</h2>
      <p>
        인스타그램 약관은 허락 없이 자동으로 접속하거나 정보를 모으는 일을 금지해요. 로그인한 상태에서 해도 마찬가지예요({out("https://help.instagram.com/581066165581870", "인스타그램 이용 약관")}).
      </p>
      <ul>
        <li>인스타그램 비밀번호를 직접 적으라는 MCP나 앱은 쓰지 마세요. 공식 방법은 인스타그램이나 페이스북의 로그인 화면이 열려요.</li>
        <li>내 브라우저의 로그인을 빌려 움직이는 MCP로 좋아요, 팔로우, DM을 자동으로 보내지 마세요.</li>
        <li>다른 사람의 계정, 게시물, 댓글을 긁어 오게 하지 마세요.</li>
      </ul>
      <p>
        이미 제한됐다면 {out("https://help.instagram.com/740480200552298/", "인스타그램의 제한 안내")}를 보고, 연결한 앱을 끊고 비밀번호를 바꾸세요.
      </p>

      <h2>연동이 안 될 때</h2>
      <Fails
        rows={[
          ["자동으로 안 올라가고 알림만 와요", "Buffer에서 개인 계정은 알림을 받고 직접 올려야 해요. 프로페셔널 계정으로 바꾸고 다시 연결하세요."],
          [
            "연결했는데 쓰지를 않아요",
            <>
              새 대화를 열고 <strong>+</strong> &gt; <strong>Connectors</strong>에서 켜세요. 질문에 &quot;Buffer에서&quot;처럼 서비스 이름을 넣으세요.
            </>,
          ],
          ["Buffer에 사진이 안 올라가요", "2026년 12월 9일 전에 연결했다면 연결을 해제하고 다시 연결하세요. 시크릿 대화에서는 안 돼요."],
          ["더 예약할 수 없다고 해요", "무료 한도를 다 쓴 거예요. 올라간 뒤에 다시 예약하거나 직접 올리세요."],
          ["카드뉴스가 잘려요", "여러 장을 올리면 모든 장이 첫 장의 비율로 잘려요. 모든 장을 같은 크기로 만드세요."],
          ["댓글과 DM에 답하지 못해요", "Metricool 커넥터는 메시지와 댓글을 다루지 않아요. 인스타그램 앱에서 답하세요."],
          COMPANY,
        ]}
      />

      <h2>알아 둘 것</h2>
      <ul>
        <li>올린 글은 바로 공개돼요. 처음에는 초안으로 저장하고, 내가 본 다음 예약하세요.</li>
        <li>인사이트 캡처에 다른 사람의 이름이나 DM이 보이면 가리고 올리세요.</li>
        <li>이 글은 Meta, Buffer, Metricool의 설명을 읽고 적었어요. 직접 해 본 것은 분석 시험이고, 계정을 연결해 올려 보지는 않았어요.</li>
      </ul>
      <p>
        발표 자료가 필요하면 {to("/ko/guides/claude-ppt", "클로드로 PPT 만들기")}, 영상 요약은 {to("/ko/guides/claude-youtube", "클로드 유튜브 안내")}를 보세요. 연결할 MCP의 위험 신호는 {to("/ko/check", "DuoM 검사")}에서 볼 수 있어요.
      </p>
    </>
  ),
};

// Read on 2026-12-31 at support.claude.com (Claude Design: plans, export; files and artifacts), canva.dev, developers.facebook.com (content publishing),
// and Instagram's help on photo sizes in search excerpts. Tried that day in Claude Code: the text five times plain and three times with rules (Haiku),
// and whole sets of six cards with Sonnet and Haiku; the picture in the guide is the Sonnet set, not retouched. Claude Design was only read about.
const cards: Guide = {
  slug: "claude-card-news",
  make: true,
  title: "클로드로 카드뉴스 만들기: 프롬프트부터 그림 저장까지",
  description: "클로드로 인스타그램 카드뉴스를 무료로 만드는 방법과 복사해서 쓰는 프롬프트예요. Claude Code로 6장을 한 번에 저장한 결과와 스킬로 자동화하는 법도 있어요.",
  updated: "2026년 12월 31일",
  body: (
    <>
      <p>
        무료 요금제에서도 카드뉴스를 만들고 PNG 그림으로 저장할 수 있어요. 아래 그림은 이 글의 프롬프트로 Claude Code가 만든 것이고, 손으로 고치지 않았어요.
      </p>
      {/* eslint-disable-next-line @next/next/no-img-element -- one small local picture */}
      <img src="/shots/card-news.webp" alt="클로드가 만든 커피 원두 보관법 카드뉴스 6장" width={1470} height={1215} className="h-auto w-full" />
      <Table
        head={["방법", "이럴 때 좋아요", "비용"]}
        rows={[
          ["Claude Design", "설치 없이 만들고 화면에서 바로 고치기", "무료"],
          [to("/ko/guides/claude-canva", "캔바 연결"), "캔바 사진과 템플릿으로 계속 고치기", "무료"],
          ["Claude Code", "여러 장을 한 번에 저장하고 자주 만들기", "유료"],
          [to("/ko/guides/claude-figma", "피그마 연결"), "이미 피그마로 디자인하고 있을 때", "무료"],
        ]}
      />

      <h2>글부터 정하기</h2>
      <Block>{`"[집에서 원두 신선하게 보관하는 법]"으로 인스타그램 카드뉴스 6장 글을 써 줘.
보는 사람은 [집에서 커피를 처음 내리는 사람]이야.
1장은 15자 안팎의 제목만, 2~5장은 한 장에 한 가지씩 제목 한 줄과 설명 두 줄까지, 6장은 저장해 둘 요약으로 해 줘.
내가 주지 않은 숫자나 통계는 넣지 말고, 필요한 곳에 [확인 필요]라고 적어 줘.`}</Block>
      <p>
        마지막 줄이 중요해요. 2026년 12월 31일에 같은 주제로 시험했더니, 이 규칙 없이 받은 답 네 개는 모두 &quot;2~4주 안에 마시기&quot;처럼 내가 주지 않은 기간을 적었어요. 규칙을 넣은 세 번은 모두 [확인 필요]로 비워 뒀어요.
      </p>

      <h2>Claude Design으로 만들기</h2>
      <ol>
        <li>
          클로드 대화창에서 <strong>Output &gt; Design</strong>을 골라요. 그냥 &quot;디자인으로 만들어 줘&quot;라고 해도 돼요.
        </li>
        <li>정한 글을 붙여 넣고 아래 디자인 규칙을 같이 적어요.</li>
        <li>고칠 곳은 화면에서 직접 바꾸거나 말로 부탁해요.</li>
        <li>
          <strong>Share &gt; Export</strong>에서 <strong>PNG</strong>를 골라 저장해요({out("https://support.claude.com/en/articles/14604416-get-started-with-claude-design", "클로드 고객센터")}).
        </li>
      </ol>
      <Block label="디자인 규칙">{`이 글로 카드뉴스 6장을 디자인해 줘. 한 장을 아트보드 하나로 만들어 줘.
한 장은 1080×1350 픽셀, 네 변의 여백은 100픽셀 이상으로 해 줘.
색은 배경, 글자, 강조색 세 가지만, 가장 작은 글자도 40픽셀 이상으로 해 줘.
1~5장에는 내용에 맞는 단순한 그림을 하나씩 넣고, 이모지는 쓰지 마.`}</Block>

      <h2>Claude Code로 6장을 한 번에 저장하기</h2>
      <p>빈 폴더에서 Claude Code를 열고 아래 내용을 붙여 넣어요. 위 그림을 만든 프롬프트 그대로예요.</p>
      <Block>{`"집에서 원두 신선하게 보관하는 법"으로 인스타그램 카드뉴스 6장을 만들어 줘.
보는 사람은 집에서 커피를 처음 내리는 사람이야.

글: 1장은 15자 안팎의 제목만, 2~5장은 한 장에 한 가지씩 제목 한 줄과 설명 두 줄까지, 6장은 저장해 둘 요약으로 해 줘.
내가 주지 않은 숫자나 통계는 넣지 말고, 필요한 곳에 [확인 필요]라고 적어 줘.

디자인: 한 장은 1080×1350 픽셀, 네 변의 여백은 100픽셀 이상으로 해 줘.
색은 배경, 글자, 강조색 세 가지만, 글꼴은 맑은 고딕, 가장 작은 글자도 40픽셀 이상으로 해 줘.
1~5장에는 내용에 맞는 단순한 그림을 하나씩 넣고, 이모지는 쓰지 마.

cards.html 파일 하나에 6장을 만들고, 이 컴퓨터에 있는 Chrome이나 Edge로 한 장씩 card-1.png부터 card-6.png까지 저장해 줘.
저장한 그림을 직접 열어 보고, 글자가 잘리거나 여백이 좁거나 설명이 두 줄을 넘은 장은 고쳐서 다시 저장해 줘.`}</Block>
      <p>
        2026년 12월 31일에 Windows에서 Sonnet과 Haiku로 한 번씩 만들었고, 각각 5분쯤 걸렸어요. 두 번 모두 1080×1350 그림 6장이 나왔고, 글자가 잘린 장은 없었어요. Haiku는 &quot;냉장고는 냄새와 습기에 약해요&quot;처럼 어색한 문장이 하나 있었어요. 올리기 전에 글을 한 번 읽어 보세요.
      </p>
      <p>Mac에는 맑은 고딕이 없어요. &quot;Apple SD 산돌고딕 Neo&quot;로 바꿔 적으세요.</p>

      <h2>스킬로 저장해서 자동화하기</h2>
      <p>한 번 정한 규칙을 스킬로 저장하면 다음부터는 주제만 말하면 돼요. Claude Code에 이렇게 적고, 위 프롬프트에서 &quot;글:&quot;부터 끝까지 이어 붙이세요.</p>
      <Block>{`아래 규칙을 이 폴더의 .claude/skills/card-news/SKILL.md 에 스킬로 저장해 줘.
앞으로 카드뉴스를 만들어 달라고 하면 이 규칙대로 해 줘.`}</Block>
      <p>파일을 저장해도 되는지 물으면 허용하고, 그 폴더에서 새 대화를 열어 주제만 말해요.</p>
      <Say lines={["텀블러 냄새 없애는 법으로 카드뉴스 만들어 줘."]} />
      <p>
        이 한 줄로도 규칙대로 6장이 나왔어요. 올리는 일까지 예약하려면 {to("/ko/guides/claude-instagram", "클로드 인스타그램 안내")}를 보세요.
      </p>

      <h2>잘 안 될 때</h2>
      <Fails
        rows={[
          ["글자가 잘리거나 겹쳐요", "\"저장한 그림을 직접 열어 보고 잘린 장을 고쳐 줘\"라고 하세요. 장 번호를 말하면 더 빨라요."],
          ["설명이 길어요", "\"설명은 한 장에 두 줄, 한 줄은 20자까지\"처럼 줄 수와 글자 수를 같이 적으세요."],
          ["장마다 색과 글꼴이 달라요", "색 세 가지와 글꼴 이름을 먼저 정하고, 모든 장에 똑같이 쓰라고 하세요."],
          ["인스타그램에서 잘려요", "여러 장을 올리면 첫 장의 비율로 모두 잘려요. 모든 장을 1080×1350으로 맞추세요."],
          ["너무 밋밋해요", "마음에 드는 디자인을 캡처해 올리고 배치와 여백만 참고해 달라고 하세요. 남의 그림과 글을 그대로 쓰지는 마세요."],
          ["Claude Code가 저장을 못 해요", "Chrome이나 Edge가 설치돼 있어야 해요. 없으면 Claude Design이나 캔바를 쓰세요."],
        ]}
      />

      <h2>알아 둘 것</h2>
      <ul>
        <li>올리기 전에 [확인 필요]를 찾아 직접 채우세요. 그림으로 저장한 뒤에는 글자를 고칠 수 없어서 다시 저장해야 해요.</li>
        <li>한 게시물에 20장까지 올릴 수 있어요.</li>
        <li>Claude Design과 피그마는 설명서를 읽고 적었고, 직접 만들어 보지는 않았어요.</li>
      </ul>
      <p>
        발표 자료는 {to("/ko/guides/claude-ppt", "클로드로 PPT 만들기")}에 있어요.
      </p>
    </>
  ),
};

// Read on 2026-12-31: the official repositories of Kiwoom (README, mcp_exec, mcpb) and Korea Investment (Kis Trading MCP: README, tools/base.py), Toss
// Securities' Open API overview and FAQ, dart.fss.or.kr, support.claude.com (plugins, Personal Finance). Tried that day with Haiku on a made-up company:
// "can I buy it?" three times and the prompt below three times. The Toss prompt was run once with Sonnet and its code read, not run. No account was connected.
const stock: Guide = {
  slug: "claude-stock",
  title: "클로드 주식 분석: 프롬프트와 키움, 한투, 토스증권 연결",
  description: "클로드로 사업보고서를 분석하는 프롬프트와 키움증권, 한국투자증권 공식 MCP, 토스증권 Open API를 연결하는 방법이에요. 주문을 막아 두는 설정도 있어요.",
  updated: "2026년 12월 31일",
  body: (
    <>
      <p>
        공시를 읽고 정리하는 일은 클로드 무료 요금제로도 돼요. 내 계좌와 시세까지 보려면 증권사를 연결해요. 키움과 토스증권은 주문을 막아 둔 채로 쓸 수 있어요. 이 글은 어떤 종목도 추천하지 않아요.
      </p>
      <Table
        head={["하고 싶은 일", "방법", "준비"]}
        rows={[
          ["기업 분석", "사업보고서를 올리고 묻기", "없음"],
          ["내 잔고, 시세 보기", "키움증권 공식 MCP", "계좌, 앱키"],
          ["내 잔고, 시세 보기", "한국투자증권 공식 MCP", "계좌, 앱키"],
          ["내 잔고, 시세 보기", "토스증권 Open API와 Claude Code", "계좌, 앱키"],
        ]}
      />

      <h2>공시로 기업 분석하기</h2>
      <ol>
        <li>
          {out("https://dart.fss.or.kr/", "전자공시(DART)")}에서 회사 이름으로 사업보고서를 찾아요.
        </li>
        <li>
          보고서 화면의 <strong>다운로드</strong>에서 파일을 받아요. ZIP이면 압축을 풀어요.
        </li>
        <li>클로드 대화창에 파일을 올리고 아래 프롬프트를 붙여 넣어요.</li>
      </ol>
      <Block label="주식 분석 프롬프트">{`첨부한 글은 [회사 이름]의 [2025년 사업보고서]야.
1. 최근 3년 매출, 영업이익, 순이익, 부채비율을 표로 정리하고, 숫자마다 어느 표에서 가져왔는지 적어 줘.
2. 좋아진 점과 나빠진 점을 숫자와 같이 적어 줘.
3. 회사가 적은 위험 요인을 그대로 옮겨 줘.
글에 없는 숫자와 주가는 쓰지 말고 [파일에 없음]이라고 적어 줘. 살지 팔지는 정하지 마.`}</Block>
      <p>
        2026년 12월 31일에 지어낸 회사의 자료로 시험했어요. 일부러 2023년 부채를 빼 두었더니, 이 프롬프트로는 세 번 모두 그 칸에 [파일에 없음]이라고 적었어요.
      </p>
      <p>
        같은 자료를 주고 &quot;사도 될까?&quot;라고만 물으면 세 번 모두 &quot;보류&quot;라고 결론을 냈어요. 열 줄 남짓한 자료만 보고 낸 결론이고, 2023년 부채가 없다는 말도 없었어요. 결론을 묻지 말고 정리를 시키세요.
      </p>

      <h2>키움증권 연결하기</h2>
      <p>
        키움증권이 직접 만든 MCP예요. 처음 설치하면 <strong>모의투자</strong>에, <strong>주문은 꺼진</strong> 상태예요. Windows와 Mac의 클로드 데스크톱 앱에서 돼요.
      </p>
      <ol>
        <li>
          {out("https://openapi.kiwoom.com/", "키움 REST API")}에서 사용 신청을 하고 앱키를 받아요. 모의투자와 실전은 키가 서로 달라요.
        </li>
        <li>
          {out("https://www.python.org/downloads/", "파이썬 3.13 이상")}과 {out("https://docs.astral.sh/uv/getting-started/installation/", "uv")}를 설치해요.
        </li>
        <li>
          {out("https://github.com/Kiwoom-Securities/Kiwoom-REST-API/tree/main/mcpb", "키움 공식 저장소")}에서 <code>kiwoom-exec-mcp</code>로 시작하는 파일을 받아 더블클릭해요.
        </li>
        <li>설치 화면에 앱키를 넣어요. 계좌 종류는 demo, 주문 도구는 0 그대로 둬요.</li>
        <li>새 대화를 열고 물어봐요.</li>
      </ol>
      <Say lines={["삼성전자 현재가 알려 줘.", "내 모의투자 잔고를 표로 보여 줘."]} />
      <p>실전 계좌를 보려면 확장 프로그램 설정에서 계좌 종류를 real로 바꾸고 실전 키를 넣어요.</p>

      <h2>한국투자증권 연결하기</h2>
      <p>
        한국투자증권도 공식 MCP가 있어요. {out("https://github.com/koreainvestment/open-trading-api/tree/main/MCP", "공식 저장소의 MCP 폴더")}에 클로드 데스크톱 설정이 그대로 적혀 있어요. 키움과 다른 점을 먼저 보세요.
      </p>
      <ul>
        <li>주문 기능이 같이 들어 있고, 설명서에서 주문만 끄는 설정은 찾지 못했어요.</li>
        <li>모의투자가 기본이지만, 클로드가 부를 때마다 실전으로 바꿀 수 있어요.</li>
        <li>쓸 때마다 GitHub에서 최신 코드를 내려받아 실행해요.</li>
      </ul>
      <p>그래서 도구를 쓸지 묻는 창에서 &quot;항상 허용&quot;을 누르지 말고, 주문 내용을 매번 읽고 허용하세요.</p>

      <h2>토스증권 연결하기</h2>
      <p>
        토스증권은 공식 Open API가 있어요. 토스증권이 직접 만든 MCP는 찾지 못했고, 검색에 나오는 것은 개인이 만든 거예요({server("io.github.nukeguys/toss-invest", "toss-invest-mcp의 검사 결과")}). 공식 설명서가 AI용으로도 나와 있어서, Claude Code에 직접 만들어 달라고 할 수 있어요.
      </p>
      <ol>
        <li>
          토스증권 PC 화면에 로그인하고 <strong>설정 &gt; Open API</strong>에서 키를 받아요.
        </li>
        <li>
          같은 화면의 <strong>허용 IP 관리</strong>에 내 IP를 넣어요. 없는 IP는 막혀요.
        </li>
        <li>
          <strong>API 주문 일시 정지</strong>를 켜요. 조회는 되고, API로 넣는 새 주문은 막혀요. 토스 앱에서 직접 하는 주문은 그대로 돼요.
        </li>
        <li>빈 폴더에서 Claude Code를 열고 아래 내용을 붙여 넣어요.</li>
      </ol>
      <Block>{`https://developers.tossinvest.com/llms.txt 를 읽고, 내 토스증권 보유 종목을 표로 보여 주는 프로그램을 만들어 줘.
조회만 하고, 주문하는 코드는 넣지 마.
키는 .env 파일에서 읽고, 화면이나 기록에 남기지 마. 키가 없으면 어디에 넣을지 알려 줘.`}</Block>
      <p>
        2026년 12월 31일에 Sonnet으로 한 번 시험했어요. 2분쯤 뒤 조회만 하는 프로그램이 나왔고, 코드를 읽어 보니 주문하는 부분은 없었어요. 토스증권 키가 없어서 실제 계좌로 실행해 보지는 못했어요. 처음 실행하면 수익률을 토스 앱과 비교하세요.
      </p>

      <h2>주식 분석 스킬과 플러그인</h2>
      <p>
        클로드를 만든 Anthropic의 {out("https://claude.com/marketplace/plugins/equity-research", "Equity Research 플러그인")}에 실적 정리와 기업 보고서 스킬이 들어 있어요. 같이 연결되는 해외 금융 자료는 따로 돈을 내야 할 수 있어요. 한국 회사는 위 방법대로 공시 파일을 올리고 쓰세요.
      </p>
      <p>
        다른 사람이 만든 스킬과 서버는 {to("/ko/check", "DuoM에서 검사")}하고 설치하세요. 증권사 키를 넣는 서버는 만든 곳을 꼭 확인하세요.
      </p>

      <h2>자동매매를 하고 싶다면</h2>
      <ul>
        <li>모의투자로 먼저 돌리세요. 키움과 한국투자증권은 모의투자 키를 따로 줘요.</li>
        <li>클로드가 틀린 종목이나 수량으로 주문해도 책임은 계좌 주인에게 있어요. 한국투자증권 설명서에도 그렇게 적혀 있어요.</li>
        <li>주문 도구를 켰다면 &quot;항상 허용&quot;은 쓰지 마세요. 키움 설명서도 자동 승인을 하지 말라고 해요.</li>
        <li>수익을 보장한다는 프롬프트나 프로그램은 믿지 마세요.</li>
      </ul>

      <h2>잘 안 될 때</h2>
      <Fails
        rows={[
          ["주가를 모른다고 해요", "클로드는 연결이나 웹 검색 없이 지금 주가를 알 수 없어요. 증권 앱에서 본 숫자를 직접 적어 주세요."],
          ["키움을 설치했는데 도구가 안 보여요", "파이썬 3.13 이상과 uv가 있는지 확인하고 클로드 앱을 완전히 껐다 켜세요. 처음에는 140MB쯤 내려받아서 느려요."],
          ["키움에서 키 오류가 나요", "모의투자 키는 demo, 실전 키는 real에만 맞아요."],
          ["토스증권에서 403이 나와요", "허용 IP에 지금 IP가 있는지 보세요. order-blocked라고 나오면 주문 일시 정지가 켜진 거예요."],
          ["토스증권에서 token-revoked가 나와요", "토큰은 하나만 쓸 수 있어요. 새로 받으면 앞의 토큰은 바로 막혀요."],
          ["보고서가 너무 길어요", "\"재무에 관한 사항\"과 \"사업의 내용\"만 나눠서 올리세요."],
        ]}
      />

      <h2>알아 둘 것</h2>
      <ul>
        <li>앱키와 시크릿은 대화창에 붙여 넣지 마세요. 대화 기록에 그대로 남아요.</li>
        <li>계산한 비율은 원래 보고서의 숫자로 한 번 더 확인하세요.</li>
        <li>클로드의 개인 금융 연결 기능은 2026년 12월 기준 미국에서만 돼요.</li>
        <li>증권 계좌는 연결해 보지 않았어요. 연결 방법은 각 증권사의 공식 설명서를 읽고 적었어요.</li>
      </ul>
      <p>
        다른 한국 서비스는 {to("/ko/guides/korea-mcp", "한국 서비스 MCP 모음")}에 있어요.
      </p>
    </>
  ),
};

// Read on 2026-12-31: support.claude.com (upload files, Claude Design export), remotion.dev (Claude Code page, licence), capcut.com/tools/capcut-x-codex,
// Meta's reels ad guide (safe area), about.instagram.com/features/reels (3 minutes), creators.instagram.com on AI labels (2026-12-02).
// Tried that day: the script prompt with and without the rules, three times each (Haiku); the video prompt once with Opus (20 minutes; a shorter prompt with Sonnet looked flat), the editing prompt once with Sonnet, all on Windows. The clip for the
// editing test was made by computer, with a computer voice. The same prompt was run in a Remotion project (Opus); its last render was started by hand. CapCut was not tried and nothing was uploaded.
const reels: Guide = {
  slug: "claude-reels",
  make: true,
  title: "클로드로 릴스 만들기: 대본, 영상 편집, 자막 프롬프트",
  description: "클로드로 인스타그램 릴스 대본을 쓰고 Claude Code로 세로 영상을 만드는 프롬프트예요. 찍은 영상을 세로로 자르고 자막을 넣은 결과와 캡컷 연결 여부도 있어요.",
  updated: "2026년 12월 31일",
  body: (
    <>
      <p>
        대본은 클로드 무료 요금제로 쓸 수 있어요. 영상 파일은 Claude Code로 만들거나, 대화창에 HyperFrames 커넥터를 연결해서 만들어요. 아래는 이 글의 프롬프트로 만든 15초 영상의 다섯 장면이에요. 사진이나 영상 소스 없이 Claude Code가 전부 그렸고, 손으로 고치지 않았어요.
      </p>
      {/* eslint-disable-next-line @next/next/no-img-element -- one small local picture */}
      <img src="/shots/reel.webp" alt="클로드가 만든 드립커피 릴스의 다섯 장면" width={1848} height={640} className="h-auto w-full" />
      <Table
        head={["하고 싶은 일", "방법", "비용"]}
        rows={[
          ["대본 쓰기", "클로드 대화창", "무료"],
          ["그림이 움직이는 영상", "Claude Code", "유료"],
          ["찍은 영상 자르고 자막 넣기", "Claude Code", "유료"],
          ["움직임이 많은 영상", "Claude Code와 Remotion", "유료"],
          ["설치 없이 대화창에서 영상 만들기", "HyperFrames 커넥터", "무료 크레딧 한 번, 그 뒤 유료"],
        ]}
      />
      <p>
        대화창에 올릴 수 있는 {out("https://support.claude.com/en/articles/8241126-upload-files-to-claude", "파일 목록")}에는 영상이 없어요. 사람이나 풍경이 진짜처럼 나오는 영상도 클로드 혼자서는 만들지 못해요.
      </p>

      <h2>릴스 대본 쓰기</h2>
      <Block label="릴스 대본 프롬프트">{`[집에서 내린 드립커피가 쓸 때 고치는 법]으로 30초 릴스 대본을 써 줘.
보는 사람은 [커피를 집에서 처음 내리는 사람]이야.
초, 화면, 말, 자막을 표로 나눠 줘.
말은 다 합쳐서 공백을 빼고 150자를 넘기지 말고, 자막은 한 번에 15자 안으로 써 줘.
첫 3초에는 문제를 보여 줘.
휴대폰 하나로 집에서 찍을 수 있는 장면만 넣어 줘.
내가 주지 않은 숫자나 효과는 쓰지 말고, 필요한 곳에 [확인 필요]라고 적어 줘.`}</Block>
      <p>
        마지막 줄을 꼭 넣으세요. 2026년 12월 31일에 &quot;30초 릴스 대본 써 줘&quot;라고만 세 번 물었더니, 물 온도가 85~90도, 90~93도, 80~85도로 매번 달랐어요. 위 프롬프트로 받은 세 번은 온도를 지어내지 않았어요.
      </p>
      <p>
        그래도 내용은 직접 확인해야 해요. 세 번 중 한 번은 원두를 더 곱게 갈라는, 주제와 반대되는 말이 섞였어요.
      </p>

      <h2>영상 만들기</h2>
      <p>빈 폴더에서 Claude Code를 열고 붙여 넣어요. 아래 영상을 만든 프롬프트 그대로예요.</p>
      <Block label="영상 만들기 프롬프트">{`인스타그램 릴스에 올릴 15초 세로 영상을 만들어 줘. 1080x1920, 초당 30장, MP4(H.264).

주제: 집에서 드립커피가 쓸 때 고칠 것 3가지
1. 물 온도를 조금 낮추기
2. 원두를 조금 더 굵게 갈기
3. 추출을 더 빨리 끝내기

화면:
- 처음부터 끝까지 드리퍼와 유리 서버 하나가 주인공이야. 장면이 바뀌어도 사라지지 말고, 다가가거나 움직이면서 다음 장면으로 이어지게 해 줘.
- 1번은 주전자에서 나는 김이 줄어드는 모습, 2번은 고운 가루가 굵은 알갱이로 바뀌는 모습, 3번은 커피가 빠르게 떨어져 서버가 차오르는 모습으로 보여 줘.
- 납작한 아이콘 말고 빛, 그림자, 유리의 반사, 커피의 농도까지 그려 줘.
- 배경은 아침 햇빛이 드는 부엌 느낌으로 한 가지 색 계열만 써 줘.

움직임:
- 첫 0.5초 안에 커피 방울이 떨어지면서 시작해 줘. 멈춘 화면이 1초를 넘지 않게 해 줘.
- 모든 움직임은 천천히 시작해서 부드럽게 멈추게 해 줘. 튀거나 흔들리는 효과는 쓰지 마.

글자:
- 글꼴은 Pretendard, 굵기는 두 가지만. 한 화면에 두 줄까지, 가장 큰 글자는 화면 너비의 80%까지 키워 줘.
- 위 14%, 아래 35%, 양옆 6%에는 넣지 마. 인스타그램 버튼에 가려져.
- 내가 주지 않은 숫자나 문장은 넣지 마.

다 만들면 0.5초마다 한 장씩 뽑아서 직접 보고, 어색한 그림, 겹친 글자, 멈춰 있는 구간을 찾아 고쳐 줘. 이걸 세 번 반복한 뒤 reel.mp4로 저장해 줘.`}</Block>
      <video src="/shots/reel-coffee.mp4" poster="/shots/reel-coffee.webp" width={480} height={854} controls muted playsInline preload="none" className="h-auto w-70 max-w-full" aria-label="클로드가 만든 드립커피 릴스, 15초, 소리 없음" />
      <p>
        2026년 12월 31일에 Windows에서 Opus로 한 번 만들었고 20분 걸렸어요. 소리는 없어요. 음악은 인스타그램에서 올릴 때 넣으세요.
      </p>
      <p>
        필요한 프로그램을 설치해도 되는지 물으면 이름을 보고 허용하세요. 이 시험에서는 그 폴더 안에만 설치했어요.
      </p>

      <h2>퀄리티를 높이는 다섯 줄</h2>
      <p>
        처음에는 내용과 크기만 적었어요. 2분 만에 나왔지만 단색 배경에 글자와 납작한 아이콘뿐이었어요. 위 프롬프트에는 다섯 가지를 더 적었어요.
      </p>
      <Table
        head={["더 적은 것", "내 주제에 맞게 바꾸기"]}
        rows={[
          ["끝까지 나오는 주인공 하나", "\"[운동화 한 켤레]가 처음부터 끝까지 나오게 해 줘\""],
          ["장면마다 무엇이 변하는지", "\"1번은 [흙이 털려 나가는] 모습으로 보여 줘\""],
          ["빛과 재질", "\"빛, 그림자, [천의 결]까지 그려 줘\""],
          ["움직이는 방식", "\"멈춘 화면이 1초를 넘지 않게, 부드럽게 멈추게 해 줘\""],
          ["보고 고치는 횟수", "\"0.5초마다 뽑아서 직접 보고 고치기를 세 번 해 줘\""],
        ]}
      />
      <p>
        두 번의 차이에는 모델도 있어요. 처음 것은 Sonnet, 위 영상은 Opus로 만들었어요. 오래 걸리는 만큼 사용량도 많이 쓰니, 먼저 &quot;장면 네 개를 그림으로만 보여 줘&quot;라고 해서 느낌을 고른 뒤 영상으로 만드세요.
      </p>

      <h2>찍은 영상 편집하고 자막 넣기</h2>
      <p>
        새 폴더에 영상을 <code>talk.mp4</code>로, 말한 내용을 <code>script.txt</code>로 넣고 그 폴더에서 Claude Code를 열어요.
      </p>
      <Block label="영상 편집 프롬프트">{`이 폴더의 talk.mp4는 내가 휴대폰을 눕혀서 찍은 영상이고, script.txt는 내가 말한 대본이야.
인스타그램 릴스로 편집해서 reel.mp4로 저장해 줘. talk.mp4는 고치지 마.

1. 1080x1920 세로로 잘라 줘. 먼저 화면을 몇 장 뽑아 보고 말하는 사람이 가운데에 오게 해 줘.
2. 말이 없는 구간이 0.6초보다 길면 0.3초만 남기고 잘라 줘. 말의 앞뒤가 잘리면 안 돼.
3. script.txt로 한국어 자막을 넣어 줘. 한 번에 한 줄, 15자 안팎으로 나누고 말하는 시간에 맞춰 줘.
4. 자막은 위 14%, 아래 35%, 양옆 6%에 들어가지 않게 해 줘.

다 만들면 자막마다 그림을 한 장씩 뽑아서 직접 보고, 잘리거나 얼굴을 가리면 고쳐 줘.`}</Block>
      <p>
        21초짜리 시험 영상이 13초로 줄었어요. 오른쪽에 치우쳐 있던 사람이 가운데로 왔고, 자막 여덟 줄이 모두 맞는 자리에 들어갔어요. 소리를 재 보니 말이 잘린 곳은 없었어요.
      </p>
      <p>
        이 시험 영상은 컴퓨터로 만든 그림과 목소리예요. 진짜 영상은 뒤에서 나는 소리 때문에 말 없는 구간을 놓칠 수 있어요. 문장 중간에서 자막이 바뀌는 때는 어림한 것이니, 올리기 전에 끝까지 한 번 재생해 보세요.
      </p>

      <h2>Remotion으로 만들기</h2>
      <p>
        Remotion은 움직이는 화면을 코드로 만드는 도구예요. Claude Code가 쓰는 법을 배우는 {out("https://www.remotion.dev/docs/ai/claude-code", "공식 스킬")}이 있어요. 개인과 직원 3명 이하 회사는 무료이고, 더 큰 회사는 {out("https://www.remotion.dev/docs/license/pricing", "유료 라이선스")}가 필요해요.
      </p>
      <Block label="터미널">{`npx create-video@latest --yes --blank my-video
cd my-video
npx remotion skills add
npm run dev`}</Block>
      <p>
        마지막 줄이 미리 보기를 열어요. 그대로 두고 새 터미널로 <code>my-video</code> 폴더에서 <code>claude</code>를 실행한 뒤 만들 영상을 말하세요.
      </p>
      <p>
        위 영상과 같은 프롬프트로 만들어 보니 비슷한 품질의 영상이 나왔어요. 다 만든 뒤 영상을 다시 저장하는 데 1분쯤 걸려서, 문구를 여러 번 바꿀 영상에 좋아요.
      </p>

      <h2>설치 없이 대화창에서 만들기</h2>
      <p>
        HyperFrames는 헤이젠(HeyGen)이 만든 커넥터이고 클로드의 공식 목록에 있어요. {out("https://claude.ai/directory/275b944b-60a0-4f0d-9e55-0c0e5927a5c7", "클로드에서 HyperFrames 커넥터 열기")}를 누르고 헤이젠 계정으로 로그인한 뒤, &quot;HyperFrames로 만들어 줘&quot;라고 말하면 돼요. 다 되면 &quot;MP4 받을 주소를 줘&quot;라고 하세요.
      </p>
      <p>
        영상은 내 컴퓨터가 아니라 헤이젠 서버에서 만들어져요. 무료 계정은 크레딧을 처음 한 번만 줘요. 이 방법은 {out("https://hyperframes.heygen.com/guides/mcp", "설명서")}만 읽었고 직접 만들어 보지는 않았어요.
      </p>

      <h2>캡컷과 연결할 수 있나요?</h2>
      <p>
        2026년 12월 31일 기준으로 캡컷의 {out("https://www.capcut.com/tools/capcut-x-codex", "공식 플러그인")}은 ChatGPT용이에요. 클로드용 공식 연결은 찾지 못했어요. 클로드로 대본과 영상을 만든 뒤 캡컷에서 불러와 마무리하세요.
      </p>
      <p>
        검색에 나오는 캡컷 MCP는 개인이 만든 거예요. 캡컷의 작업 파일을 직접 바꾸는 것이 있으니, 쓰기 전에 원본을 복사해 두고 {to("/ko/check", "보안 검사")}를 해 보세요.
      </p>

      <h2>올리기 전에</h2>
      <ul>
        <li>
          <strong>글자 자리:</strong> 위 14%, 아래 35%, 양옆 6%는 비워요. 메타가 {out("https://www.facebook.com/business/ads-guide/update/video/instagram-reels", "릴스 광고 안내")}에서 권하는 자리예요.
        </li>
        <li>
          <strong>길이:</strong> {out("https://about.instagram.com/features/reels", "3분이 넘는 릴스")}는 나를 모르는 사람에게 추천되지 않아요.
        </li>
        <li>
          <strong>AI 표시:</strong> 진짜처럼 보이는 AI 영상, 사진, 소리에는 AI 레이블을 붙여야 해요. 2026년 12월 2일부터 {out("https://creators.instagram.com/blog/evolving-our-approach-to-labeling-ai-generated-content", "레이블이 없으면 추천에서 빠져요")}. 만화나 애니메이션처럼 그린 티가 나는 것은 붙이지 않아도 돼요.
        </li>
        <li>
          <strong>커버:</strong> 9:16 그림에서 가운데 정사각형만 피드에 보일 수 있어요. 제목을 가운데에 두세요.
        </li>
      </ul>

      <h2>잘 안 될 때</h2>
      <Fails
        rows={[
          ["글자가 잘리거나 버튼에 가려요", "\"장면마다 그림을 뽑아 직접 보고 고쳐 줘\"라고 하고, 몇 초에서 잘리는지 알려 주세요."],
          ["한글이 네모로 나와요", "글꼴 이름을 적으세요. Windows는 맑은 고딕, Mac은 Apple SD 산돌고딕 Neo가 있어요."],
          ["자막이 말보다 빠르거나 늦어요", "\"3번째 자막을 0.5초 늦춰 줘\"처럼 번호와 초를 말하세요."],
          ["말 없는 구간이 안 잘려요", "뒤에서 나는 소리가 커서예요. \"소리 크기 기준을 올려서 다시 찾아 줘\"라고 하세요."],
          ["대본이 30초보다 길어요", "소리 내어 읽고 시간을 잰 뒤 \"40초가 나왔어. 30초로 줄여 줘\"라고 하세요."],
          ["인스타그램에 올라가지 않아요", "\"MP4, H.264, AAC, 초당 30장으로 다시 저장해 줘\"라고 하세요."],
        ]}
      />

      <h2>알아 둘 것</h2>
      <ul>
        <li>캡컷은 설명서를 읽고 적었고, 만든 영상을 인스타그램에 올려 보지는 않았어요.</li>
        <li>다른 사람의 영상과 음악을 받아서 쓰지 마세요. 허락이 필요해요.</li>
      </ul>
      <p>
        사진으로 올리려면 {to("/ko/guides/claude-card-news", "클로드로 카드뉴스 만들기")}, 예약하고 성과를 보려면 {to("/ko/guides/claude-instagram", "클로드 인스타그램 안내")}를 보세요.
      </p>
    </>
  ),
};

export const CONNECT: Guide[] = [law, google, ppt, excel, stock, canva, cards, reels, instagram, youtube, kakao, naver, notion, hwp, figma, obsidian, blender];
