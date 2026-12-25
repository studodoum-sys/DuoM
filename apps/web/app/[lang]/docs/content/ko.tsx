import Link from "next/link";
import { Block, C, CLIENT_IDS, H3, McpClientsTable, Muted, NPX, RuleFilesTable, SAMPLES, Section, SITE, SkillFoldersTable, SKILL_TREE, SKILLS_VIDEO, Table, type DocsContent } from "../parts";
import { Video } from "../video";
import { CLAUDE_PLUGIN_URL } from "@/lib/site";

export const ko: DocsContent = {
  intro:
    "DuoM은 코딩 에이전트용 MCP 서버, 스킬, 규칙, 미리 구성된 스택을 찾아 위험 요소를 검사하고, 쓰는 도구에 명령 한 줄로 설치해 줘요. 웹사이트, CLI, REST API, MCP 어디서 쓰든 똑같이 동작해요.",
  toc: [
    ["basics", "MCP, 스킬, 규칙, 스택이란?"],
    ["mcp", "MCP 서버 자세히"],
    ["skills", "에이전트 스킬 자세히"],
    ["rules", "규칙 자세히"],
    ["stacks", "스택 자세히"],
    ["what", "DuoM에 있는 것"],
    ["quick-start", "빠른 시작"],
    ["install-mcp", "MCP 서버 설치"],
    ["install-skill", "스킬 설치"],
    ["install-rule", "규칙 설치"],
    ["install-stack", "스택 설치"],
    ["cli", "DuoM CLI 레퍼런스"],
    ["pull-requests", "풀 리퀘스트 검사"],
    ["risk", "위험 신호"],
    ["pin", "버전 고정"],
    ["code", "코드가 하는 일"],
    ["watch", "서버 지켜보기"],
    ["sign-in", "계정과 로그인"],
    ["api-keys", "API 키"],
    ["agents", "AI 에이전트에서 DuoM 쓰기"],
    ["rest", "REST API"],
    ["makers", "제작자용 안내"],
    ["popularity", "인기 점수"],
    ["licenses", "라이선스와 출처 표기"],
    ["troubleshooting", "문제 해결"],
    ["self-hosting", "직접 호스팅과 개발"],
  ],
  body: (
    <>
      <Section id="basics" title="MCP, 스킬, 규칙, 스택이란?">
        <p>
          Claude Code, Cursor, Codex 같은 AI 코딩 에이전트는 기본적으로 대화하고 코드를 고치는 일만 해요. 아래 네 가지는 에이전트에게 능력을 더하는 서로 다른
          방법이에요.
        </p>
        <H3>MCP 서버: 에이전트의 손</H3>
        <p>
          에이전트가 바깥 서비스를 직접 쓰게 해 주는 프로그램이에요. GitHub MCP가 있으면 에이전트가 이슈를 읽고 PR을 만들고, Notion MCP가 있으면 문서를 읽고
          써요. MCP(Model Context Protocol)는 그 연결 방식의 표준 이름이에요. 내 컴퓨터에서 실행되는 서버(npm, PyPI, Docker)와, 회사 서버에 연결만 하는 원격
          서버가 있어요. 원격 서버는 보통 그 서비스에 로그인만 하면 돼요.
        </p>
        <H3>스킬: 에이전트의 업무 매뉴얼</H3>
        <p>
          SKILL.md 파일이 든 폴더로, 특정 작업을 잘하는 방법(가끔 스크립트 포함)을 적어 둔 거예요. 예를 들어 PDF 만들기, 테스트 먼저 쓰기 같은 거예요. 에이전트는
          평소에는 스킬의 이름과 한 줄 설명만 알고 있다가, 그 작업이 필요할 때만 전체를 읽어요. 그래서 많이 설치해도 부담이 적어요.
        </p>
        <H3>규칙: 프로젝트의 사내 규칙</H3>
        <p>
          AGENTS.md나 CLAUDE.md 같은 파일에 적는 코딩 규칙이에요. 스킬과 달리 에이전트가 <b>모든 작업에서 항상</b> 읽어요. 예를 들어 &quot;Next.js에서는 이 방식을
          써라&quot; 같은 거예요. 실행되는 코드는 없고 글만 있어요.
        </p>
        <H3>스택: 세트 메뉴</H3>
        <p>한 상황(예: Next.js + Supabase)에 필요한 MCP 서버, 스킬, 규칙을 묶은 거예요. 명령 한 번으로 모두 설치돼요.</p>
        <Table
          head={["이럴 때", "고를 것"]}
          rows={[
            ["에이전트가 데이터베이스, Slack, 결제 같은 외부 서비스를 직접 다뤄야 해요", "MCP 서버"],
            ["특정 작업을 늘 같은 방식으로 잘하게 하고 싶어요", "스킬"],
            ["이 프로젝트의 코딩 방식을 항상 지키게 하고 싶어요", "규칙"],
            ["처음 시작해서 필요한 걸 한 번에 갖추고 싶어요", "스택"],
          ]}
        />
        <H3>&quot;공식&quot; 표시</H3>
        <p>
          제품을 만든 회사가 직접 제공하는 MCP 서버(GitHub, Stripe, Notion, Figma 등)에는 <b>공식</b> 표시가 붙고 목록 위쪽에 나와요. 대부분 공식 MCP
          레지스트리에서 가져오지만, Slack, Asana, HubSpot, Higgsfield, Roblox Studio처럼 레지스트리에 없는 회사 공식 서버는 DuoM이 회사 문서를 확인해 직접
          추가했어요. 이런 서버는 상세 페이지의 출처에 회사 문서 링크가 있어요.
        </p>
      </Section>

      <Section id="mcp" title="MCP 서버 자세히">
        <p>MCP 서버는 에이전트가 바깥 서비스나 내 컴퓨터의 프로그램을 직접 쓰게 해 주는 연결 장치예요. MCP(Model Context Protocol)는 Anthropic이 2024년 11월에 공개한 열린 표준이라, 서버 하나를 만들면 Claude Code, Codex, Cursor, VS Code, Antigravity, Gemini CLI 같은 여러 도구에서 함께 쓸 수 있어요.</p>
        <H3>세 부분으로 나뉘어요</H3>
        <ul className="list-disc space-y-2 pl-5">
          <li><b>호스트</b>: 내가 쓰는 AI 도구예요. Claude Code, Cursor 같은 것이에요.</li>
          <li><b>클라이언트</b>: 호스트 안에서 서버 하나와의 연결을 맡는 부분이에요. 서버마다 하나씩 생겨요.</li>
          <li><b>서버</b>: GitHub, 데이터베이스, 브라우저처럼 실제 대상과 통신하는 프로그램이에요.</li>
        </ul>
        <H3>서버가 에이전트에게 주는 것</H3>
        <ul className="list-disc space-y-2 pl-5">
          <li><b>도구</b>(tools): 에이전트가 부르는 동작이에요. 예: 이슈 만들기, 쿼리 실행.</li>
          <li><b>리소스</b>(resources): 에이전트가 읽을 수 있는 데이터예요. 예: 파일, 문서.</li>
          <li><b>프롬프트</b>(prompts): 서버가 미리 만들어 둔 작업 지시문이에요.</li>
        </ul>
        <p>대부분의 서버는 도구 위주예요. DuoM 서버 페이지의 도구 목록이 바로 이 tools예요.</p>
        <H3>에이전트가 MCP 도구를 쓰는 순서</H3>
        <ol className="list-decimal space-y-2 pl-5">
          <li><b>연결</b>: 도구가 시작할 때 설정에 적힌 서버를 실행하거나(로컬) 주소로 연결해요(원격).</li>
          <li><b>목록</b>: 서버에 도구 목록을 물어서 도구 이름, 설명, 받는 값을 에이전트에게 알려 줘요.</li>
          <li><b>호출</b>: 요청에 맞는 도구가 있으면 에이전트가 그 도구를 불러요. 대부분의 AI 도구는 실행 전에 허락을 물어요.</li>
          <li><b>결과</b>: 서버가 돌려준 결과를 에이전트가 읽고 다음 일을 이어 가요.</li>
        </ol>
        <p>스킬과 달리, 켜 둔 서버의 도구 설명은 보통 처음부터 에이전트가 기억하는 대화 내용(컨텍스트)에 들어가요. 쓰지 않는 서버는 꺼 두는 게 좋아요.</p>
        <H3>로컬 서버와 원격 서버</H3>
        <Table
          head={["","로컬 서버","원격 서버"]}
          rows={[["실행되는 곳","내 컴퓨터 (npx, uvx, Docker로 실행)","서비스 회사의 서버 (주소로 연결)"],["설정에 적는 것","command, args, env","url, 필요하면 헤더나 로그인"],["키","내 설정 파일의 env에 들어가요","보통 그 서비스에 로그인해요"],["잘 맞는 일","내 파일, 브라우저, 로컬 프로그램 다루기","회사 서비스(이슈, 문서, 결제) 다루기"]]}
        />
        <H3>설정 모양</H3>
        <Block label="mcp.json">{SAMPLES.mcpConfig}</Block>
        <p>도구마다 파일 위치와 형식이 조금씩 달라요(Codex는 TOML). 위치는 <a href="#install-mcp" className="underline">MCP 서버 설치</a>의 표에 있어요. DuoM은 이 설정을 도구에 맞게 만들어 주고, 키 칸은 비워 둬요.</p>
        <H3>설치 전에 확인할 것</H3>
        <ul className="list-disc space-y-2 pl-5">
          <li>로컬 서버는 내 컴퓨터에서 내 권한으로 실행돼요. 소스 저장소가 공개돼 있는지 보세요.</li>
          <li>버전을 고정하세요. <C>@latest</C>는 다음 실행 때 다른 코드가 받아질 수 있어요. DuoM은 검사한 버전으로 설치해요.</li>
          <li>키는 설정 파일에 그대로 저장돼요. 그 파일을 공유하거나 저장소에 올리지 마세요.</li>
          <li>다른 사람이 쓴 글(이슈, 웹페이지, 메일)을 읽는 도구와 쓰기 도구가 함께 있으면, 그 글 속 지시를 에이전트가 따를 위험(프롬프트 인젝션)이 있어요. DuoM은 이런 조합을 <a href="#risk" className="underline">위험 신호</a>로 보여 줘요.</li>
        </ul>
        <Muted>
          <Link href="/?type=mcp" className="text-fg underline">MCP 서버 목록 보기 →</Link>
        </Muted>
      </Section>

      <Section id="skills" title="에이전트 스킬 자세히">
        <p>스킬은 에이전트에게 주는 업무 매뉴얼이에요. 사람이 처음 맡은 일을 할 때 매뉴얼을 펴 보듯, 에이전트도 그 일이 필요할 때 스킬을 펴서 적힌 순서대로 일해요. 같은 스킬 폴더를 Claude Code, Codex, Cursor, VS Code, Antigravity, Gemini CLI가 함께 읽어요.</p>
        <Video {...SKILLS_VIDEO} play="재생" />
        <H3>폴더 안에 있는 것</H3>
        <Block>{SKILL_TREE}</Block>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <C>SKILL.md</C>: 필수: 이름, 설명, 작업 순서
          </li>
          <li>
            <C>scripts/</C>: 선택: 에이전트가 실행하는 코드
          </li>
          <li>
            <C>reference.md</C>: 선택: 필요할 때만 읽는 참고 자료
          </li>
        </ul>
        <p>꼭 있어야 하는 건 SKILL.md 하나예요. 스크립트와 참고 자료는 필요한 스킬만 넣어요.</p>
        <H3>SKILL.md 모양</H3>
        <Block label="SKILL.md">{SAMPLES.skillMd}</Block>
        <p>
          맨 위 --- 사이가 머리말이에요. <C>name</C>은 스킬 이름이고 폴더 이름과 같게 맞춰요. <C>description</C>은 무엇을 하고 언제 쓰는지예요. 에이전트는 이 설명을 보고 지금 이 스킬이 필요한지 판단해서, &quot;언제 쓰는지&quot;를 분명히 적는 게 가장 중요해요. 머리말 아래 본문에는 작업 순서를 적어요.
        </p>
        <H3>에이전트가 스킬을 쓰는 순서</H3>
        <ol className="list-decimal space-y-2 pl-5">
          <li>
            <b>시작할 때</b>: 설치된 모든 스킬의 name과 description만 읽어요. 스킬 하나에 한두 줄이라 많이 설치해도 부담이 적어요.
          </li>
          <li>
            <b>일을 받았을 때</b>: 요청이 어떤 스킬의 description과 맞으면 그 스킬의 SKILL.md 본문을 읽어요.
          </li>
          <li>
            <b>더 필요할 때</b>: 본문이 가리키는 참고 파일을 읽거나 scripts의 코드를 실행해요. 필요 없으면 열지 않아요.
          </li>
        </ol>
        <p>이렇게 필요한 만큼만 단계적으로 읽기 때문에, 스킬은 에이전트가 기억하는 대화 내용(컨텍스트)을 거의 차지하지 않아요. 규칙(AGENTS.md, CLAUDE.md)은 반대로 매번 처음부터 끝까지 읽혀요.</p>
        <H3>직접 만들어 보기</H3>
        <ol className="list-decimal space-y-2 pl-5">
          <li>폴더를 만들고 그 안에 SKILL.md를 써요. 폴더 이름과 name을 같게 해요.</li>
          <li>
            쓰는 도구의 스킬 폴더에 넣어요. 위치는 <a href="#install-skill" className="underline">스킬 설치</a>의 표에 있어요.
          </li>
          <li>도구를 다시 열거나 새 대화를 시작하고, description에 적은 일을 시켜 봐요.</li>
        </ol>
        <H3>설치 전에 확인할 것</H3>
        <p>스킬의 스크립트는 에이전트가 내 컴퓨터에서 내 권한으로 실행해요. 모르는 곳의 스킬은 SKILL.md와 scripts 폴더를 먼저 읽어 보세요. DuoM의 스킬 페이지에는 원본 저장소와 라이선스가 나오고, DuoM은 확인한 커밋의 폴더를 그대로 설치해요.</p>
        <Muted>
          <Link href="/?type=skill" className="text-fg underline">스킬 목록 보기 →</Link>
        </Muted>
      </Section>

      <Section id="rules" title="규칙 자세히">
        <p>규칙은 프로젝트에 두는 지침 파일이에요. 에이전트는 이 파일을 작업할 때마다 처음에 읽고 그대로 따라요. 새로 온 동료에게 건네는 우리 팀 방식 문서와 비슷해요.</p>
        <H3>파일 이름</H3>
        <p><C>AGENTS.md</C>는 Codex, Cursor, VS Code 같은 여러 도구가 함께 읽는 공용 형식이에요. Claude Code는 <C>CLAUDE.md</C>, Gemini CLI는 <C>GEMINI.md</C>를 읽어요. 도구별 파일은 <a href="#install-rule" className="underline">규칙 설치</a>의 표에 있어요.</p>
        <H3>무엇을 적나</H3>
        <Block label="AGENTS.md">{SAMPLES.agentsMd}</Block>
        <p>빌드와 테스트 명령, 코드 스타일, 하지 말아야 할 것처럼 에이전트가 코드만 보고는 알기 어려운 것을 적어요.</p>
        <H3>스킬과 다른 점</H3>
        <Table
          head={["","규칙","스킬"]}
          rows={[["읽는 때","작업할 때마다 처음에 전부","그 일이 필요할 때만"],["담는 것","이 프로젝트의 방식","특정 작업을 하는 방법"],["길이","짧을수록 좋아요","길어도 괜찮아요"],["실행되는 코드","없어요","있을 수 있어요"]]}
        />
        <H3>잘 쓰는 법</H3>
        <ul className="list-disc space-y-2 pl-5">
          <li><b>짧게</b>: 매번 전부 읽혀서, 길수록 에이전트가 기억할 공간을 차지해요.</li>
          <li><b>구체적으로</b>: ‘깔끔하게’ 대신 실제 명령과 예를 적어요.</li>
          <li><b>폴더별로</b>: AGENTS.md 표준에서는 하위 폴더에 AGENTS.md를 두면, 그 폴더 작업에는 더 가까운 파일이 우선해요.</li>
        </ul>
        <p>DuoM으로 규칙을 설치하면 파일 끝에 표시된 블록 하나만 추가되고, 내가 쓴 내용은 그대로 남아요.</p>
        <Muted>
          <Link href="/?type=rule" className="text-fg underline">규칙 목록 보기 →</Link>
        </Muted>
      </Section>

      <Section id="stacks" title="스택 자세히">
        <p>스택은 DuoM이 만든 묶음이에요. 한 가지 상황(예: Next.js와 Supabase로 웹앱 만들기)에 필요한 MCP 서버, 스킬, 규칙을 함께 골라 뒀어요.</p>
        <H3>예: Next.js + Supabase 스택에 든 것</H3>
        <Block>{SAMPLES.stackMembers}</Block>
        <H3>설치하면 일어나는 일</H3>
        <ol className="list-decimal space-y-2 pl-5">
          <li>모든 구성원과 위험 신호를 한 번에 보여 주고 한 번만 확인받아요.</li>
          <li>MCP 서버는 도구 설정에, 스킬은 스킬 폴더에, 규칙은 지침 파일에 들어가요.</li>
          <li>키가 필요한 서버는 빈칸으로 들어가요. 서버 페이지의 필요한 것을 보고 채우세요.</li>
          <li>이미 설정돼 있거나 도구가 지원하지 않는 구성원은 건너뛰어요. 지울 때는 스택 전체가 한 번에 빠져요.</li>
        </ol>
        <H3>이럴 때 좋아요</H3>
        <ul className="list-disc space-y-2 pl-5">
          <li>새 프로젝트를 시작하면서 필요한 걸 한 번에 갖추고 싶을 때</li>
          <li>팀원 모두가 같은 구성으로 시작해야 할 때</li>
          <li>무엇을 골라야 할지 아직 모를 때</li>
        </ul>
        <Muted>
          <Link href="/?type=stack" className="text-fg underline">스택 목록 보기 →</Link>
        </Muted>
      </Section>

      <Section id="what" title="DuoM에 있는 것">
        <Table
          head={["종류", "무엇인가요", "설치되는 곳", "이름 형태"]}
          rows={[
            ["MCP 서버", "에이전트에 새 도구(GitHub, 데이터베이스, 브라우저 등)를 주는 프로그램이에요.", "도구의 MCP 설정 파일", <C key="m">io.github.owner/repo</C>],
            ["스킬", "SKILL.md가 든 폴더예요. 작업에 필요할 때 에이전트가 불러오는 지침(가끔 스크립트 포함)이에요. Claude Code, Codex, Cursor, Antigravity, Gemini CLI 등이 같은 표준을 읽어요.", "도구의 스킬 폴더(아래 참고)", <C key="s">skill/owner/repo/name</C>],
            ["규칙", "DuoM이 프레임워크별로 쓴 코딩 규칙으로, 에이전트가 모든 작업에서 읽어요.", "AGENTS.md, CLAUDE.md 또는 GEMINI.md", <C key="r">rule/nextjs</C>],
            ["스택", "한 상황(예: Next.js + Supabase)에 맞춘 MCP 서버·스킬·규칙 묶음이에요.", "구성원마다 각자의 위치", <C key="k">stack/nextjs-supabase</C>],
          ]}
        />
        <Muted>
          MCP 서버는 공식 MCP 레지스트리에서 가져오고 자동으로 갱신돼요. 레지스트리에 없는 유명한 서버는 제작자의 GitHub 저장소와 패키지를 확인하고 DuoM이 추가했어요. 제작자가 레지스트리에 배포하면 그 항목으로 바뀌어요. 스킬은 라이선스가 허용하는 공개 GitHub 저장소에서만 가져오고, DuoM이
          검사한 커밋에 고정돼요. 규칙과 스택은 DuoM이 직접 써요.
        </Muted>
      </Section>

      <Section id="quick-start" title="빠른 시작">
        <ol className="list-decimal space-y-2 pl-5">
          <li>위쪽 탭(MCP, 스킬, 스택, 규칙)이나 모든 종류를 한 번에 찾는 검색창으로 찾아보세요.</li>
          <li>항목을 열고 오른쪽의 위험 신호를 읽어 보세요. 높은 위험은 ⬣로 표시되고, 설치 전에 확인을 받아요.</li>
          <li>
            <b>설치</b> 아래에서 쓰는 도구를 고르세요. 다음에도 기억해요. 그다음 <b>…에 추가</b>(Cursor, VS Code, LM Studio용 원클릭 링크)를 누르거나
            명령을 복사하세요.
          </li>
          <li>
            마음이 바뀌었나요? <C>{NPX} remove &lt;이름&gt;</C>은 DuoM이 추가한 것만 정확히 빼고, <C>{NPX} undo</C>는 마지막 추가를 되돌려요.
          </li>
        </ol>
        <Block label="터미널에서도 똑같이, 프로젝트 폴더에서">{SAMPLES.quick}</Block>
      </Section>

      <Section id="install-mcp" title="MCP 서버 설치">
        <Muted>서버 페이지마다 도구가 지원하는 방법을 보여 줘요. 어느 방법이든 @latest가 아니라 DuoM이 검사한 버전을 설치해요.</Muted>
        <McpClientsTable
          head={["도구", "방법", "설정 파일 (macOS / Linux)", "Windows"]}
          how={{ deeplink: "원클릭 링크 (명령과 설정도 제공)", command: "터미널 명령", snippet: "설정 조각", linux: "Linux" }}
        />
        <Muted>
          Claude 앱(웹, 컴퓨터, 휴대폰)에서는 주소가 있는 서버를 커넥터로 써요. 서버 페이지에서 <b>Claude 앱</b>을 고르고 버튼을 누르세요. 내 컴퓨터에서 실행하는 서버는 컴퓨터에 설치한 앱에서만 돼요. <Link href="/ko/connectors" className="underline">클로드 커넥터 추천</Link>
        </Muted>
        <Muted>
          Antigravity는 앱의 <b>Plugins &gt; Installed &gt; MCP Servers</b>에서 연결해요. 원격 서버는 <b>+</b>와 <b>Custom</b>을 눌러 주소만 넣고, 내 컴퓨터에서 실행하는 서버는 <b>Copy Config File Path</b>로 파일 위치를 복사해서 적어요. SSE 방식의 서버는 지원하지 않아요. <Link href="/ko/guides/antigravity-mcp" className="text-fg underline">자세한 방법</Link>
        </Muted>
        <Block label="DuoM CLI로 (위의 모든 도구에서 동작, --option으로 다른 실행 방식 선택)">{SAMPLES.mcp}</Block>
        <Muted>
          API 키는 링크나 명령에 절대 넣지 않아요. 설정에는 빈 값(예: <C>&quot;GITHUB_TOKEN&quot;: &quot;&quot;</C>)이 들어가고, 무엇을 채워야 하는지는
          페이지의 <b>필요한 것</b>에 나와요. DuoM은 내 키를 볼 수 없어요.
        </Muted>
        <Muted>
          처음이라면 <Link href="/ko/guides" className="text-fg underline">MCP 안내</Link>를 먼저 보세요. Claude Code, Cursor, Antigravity 설치법과 설치 전 보안 확인을 정리했어요. 무엇을 깔지 모르겠다면 <Link href="/ko/start" className="text-fg underline">추천 서버</Link>부터 보세요.
        </Muted>
      </Section>

      <Section id="install-skill" title="스킬 설치">
        <p>Claude 앱에 넣으려면 스킬 페이지에서 Claude 앱을 고르세요. ZIP을 받아 claude.ai/plugins에 올리면 돼요. 아래는 코딩 도구에 설치하는 방법이에요.</p>
        <Muted>
          스킬은 폴더예요. 설치는 DuoM이 검사한 커밋의 그 폴더를 도구가 스킬을 읽는 곳에 복사하는 거예요. 기본으로는 현재 프로젝트에 들어가고,{" "}
          <C>--global</C>을 붙이면 모든 프로젝트에서 쓸 수 있어요.
        </Muted>
        <SkillFoldersTable head={["도구", "프로젝트 폴더", "--global일 때", "확인한 문서"]} unsupported="지원 안 함: 문서화된 스킬 폴더 없음" docs="문서" />
        <Block>{SAMPLES.skill}</Block>
        <Muted>
          <C>--client</C> 없이 설치하면 Codex, Cursor, VS Code, Antigravity, Gemini CLI가 함께 읽는 공용 폴더 <C>.agents/skills</C>에 들어가요. Claude Code는 이
          폴더를 읽지 않으니 <C>--client claude-code</C>를 붙이세요. 위 폴더는 모두 각 도구의 공식 문서에서 확인했어요(2026년 12월). 문서화된 폴더가
          없는 도구는 추측하지 않고 거절해요. Gemini CLI는 스킬을 새 기능으로 표시하고, 일부 Cursor 사용자는 <C>.agents/skills</C>가 잘 인식되지
          않는다고 해서 Cursor에는 <C>.cursor/skills</C>를 써요. 이미 있는 폴더는 덮어쓰지 않아요. 스킬의 라이선스 파일과 출처를 적은{" "}
          <C>DUOM-SOURCE.txt</C>가 함께 설치돼요.
        </Muted>
      </Section>

      <Section id="install-rule" title="규칙 설치">
        <Muted>
          규칙은 에이전트가 모든 작업에서 읽는 지침 파일에 추가되는 글이에요. DuoM은 그 파일을 다시 쓰지 않아요. 파일 끝에 표시
          (<C>&lt;!-- duom:rule/nextjs --&gt;</C> … <C>&lt;!-- /duom:rule/nextjs --&gt;</C>) 사이로 블록 하나만 추가해요. 같은 규칙은 두 번 추가되지
          않고, <C>{NPX} remove rule/nextjs</C>는 그 블록만 빼서 그동안 내가 고친 내용은 그대로 남아요.
        </Muted>
        <RuleFilesTable head={["도구", "프로젝트 안의 파일"]} unsupported="지원 안 함: 문서화된 규칙 파일 없음" />
        <Muted>
          Claude Code는 <C>CLAUDE.md</C>를 읽고, CLAUDE.md가 없을 때만 <C>AGENTS.md</C>를 읽어요. 그래서 프로젝트에 AGENTS.md만 있으면 DuoM은{" "}
          <C>@AGENTS.md</C>로 시작하는 CLAUDE.md를 만들어(Anthropic이 문서화한 가져오기 방식) AGENTS.md도 계속 읽히게 해요. CLAUDE.md가 가져오는
          AGENTS.md에 이미 규칙이 있으면 다시 추가하지 않아서, Claude가 두 번 읽지 않아요.
        </Muted>
        <Block>{SAMPLES.rule}</Block>
      </Section>

      <Section id="install-stack" title="스택 설치">
        <Muted>
          스택은 구성원을 모두 설치해요. MCP 서버는 도구 설정에, 스킬은 스킬 폴더에, 규칙은 지침 파일에 들어가요. 먼저 모든 구성원과 위험 신호를
          보여 주고 한 번만 확인받아요. 설치할 수 없는 구성원(이미 설정돼 있거나, 도구에 그 종류를 둘 곳이 없는 경우)은 건너뛰고 나머지는 진행해요.{" "}
          <C>{NPX} remove stack/nextjs-supabase</C>로 스택 전체를 다시 뺄 수 있어요.
        </Muted>
        <Block>{SAMPLES.stack}</Block>
        <Muted>
          MCP 서버가 들어 있는 스택은 도구마다 MCP 설정 파일이 달라서 <C>--client</C>가 필요해요.
        </Muted>
      </Section>

      <Section id="cli" title="DuoM CLI 레퍼런스">
        <Muted>
          Node.js 20 이상에서 동작하고, 미리 설치할 건 없어요. 버전을 적지 않은 명령은 npm의 최신 버전으로 실행돼요. 에이전트에 붙여 두는 MCP 서버
          설정만 <C>@duom/cli@1.4</C>처럼 버전을 적어요. 계속 켜져 있는 설정이라, 큰 변경이 저절로 들어오지 않게 하려는 거예요. 무언가 쓰기 전에 바뀔 내용과 위험 신호를 보여 주고 물어봐요. 높은 위험 신호가 있으면 항상 <C>yes</C>를 직접
          입력해야 하고, <C>--yes</C>만으로는 건너뛸 수 없어요.
        </Muted>
        <Block>{SAMPLES.cli}</Block>
        <Table
          head={["명령", "하는 일"]}
          rows={[
            [<C key="a">add</C>, "검사하고, 바뀔 내용을 보여 주고, 물어본 뒤 설치해요."],
            [<C key="r">remove</C>, "언제 추가했든 내가 추가한 항목 하나를 빼요(스택 이름이면 구성원 전체)."],
            [<C key="u">undo</C>, "마지막 add나 fix가 어디에서 무엇을 바꿨는지 보여 주고, 물어본 뒤 되돌려요."],
            [<C key="ch">check</C>, "설치하기 전에 확인해요. claude mcp add나 npx로 시작하는 명령, 서버 주소를 그대로 붙이면 돼요. 설치하거나 실행하지 않아요."],
            [<C key="au">audit</C>, "AI 도구에 이미 있는 MCP 서버의 위험 신호와 알려진 취약점을 확인해요. 아무것도 바꾸지 않아요."],
            [<C key="f">fix</C>, "알려진 문제가 있는 고정 버전을 권하는 버전으로 바꿔요. 먼저 보여 주고 한 번 물어봐요. undo로 되돌려요."],
            [<C key="di">diff</C>, "업데이트하기 전에 npm·PyPI 패키지의 두 버전 사이에 코드가 어떻게 달라졌는지 보여 줘요. 아무것도 실행하지 않아요."],
            [<C key="w">watch</C>, "Claude Code가 켜질 때 하루 한 번(폴더마다) 확인하고, 새 문제만 알려줘요. Claude Code 설정에 훅 하나를 넣고, watch off가 그걸 다시 빼요."],
            [<C key="m">mcp</C>, "에이전트용 로컬 MCP 서버를 시작해요(AI 에이전트에서 DuoM 쓰기 참고)."],
          ]}
        />
        <Table
          head={["옵션", "뜻"]}
          rows={[
            [<C key="1">--client</C>, `쓰는 도구: ${CLIENT_IDS}. MCP 서버와 MCP 서버가 든 스택에 필요해요.`],
            [<C key="2">--global</C>, "스킬: 홈 폴더에 설치해서 모든 프로젝트에서 써요."],
            [<C key="3">--option N</C>, "MCP 서버: 실행 방식이 여러 개일 때 N번째 설치 옵션을 써요(0이 첫 번째)."],
            [<C key="4">--yes</C>, "설치하거나 고치기 전에 묻는 질문을 건너뛰어요. 물어볼 터미널이 없을 때 필요해요."],
            [<C key="5">--allow-high</C>, "높은 위험 신호가 있어도 묻지 않고 설치해요. 신호를 읽은 뒤에만 쓰세요."],
          ]}
        />
        <Table
          head={["환경 변수", "뜻"]}
          rows={[
            [<C key="a">DUOM_API_URL</C>, "직접 호스팅한 DuoM에만 써요(직접 호스팅 참고). 이 사이트를 쓰려면 비워 두세요."],
            [<C key="b">DUOM_API_KEY</C>, "더 높은 요청 한도를 위한 선택 사항 API 키예요."],
          ]}
        />
        <Muted>
          설치 기록은 <C>~/.duom/history.json</C>에, DuoM이 바꾸기 전 모든 파일의 안전 사본은 <C>~/.duom/backups/</C>에 있어요. <C>remove</C>와{" "}
          <C>undo</C>는 사본으로 파일을 덮어쓰지 않고 DuoM이 넣은 것(MCP 서버 항목 하나, 규칙 블록 하나, 스킬 폴더 하나)만 빼서, 그 뒤에 내가 고친
          내용은 남아요. <C>fix</C> 다음의 <C>undo</C>는 버전만 예전으로 되돌려요.
        </Muted>
      </Section>

      <Section id="pull-requests" title="풀 리퀘스트 검사">
        <Muted>DuoM Check는 GitHub Action이에요. 풀 리퀘스트가 MCP 설정 파일을 바꾸면 위험 신호, 고정된 버전의 알려진 취약점, 그대로 적힌 키, 너무 넓게 연 폴더를 해당 줄에 표시해요. 계정이나 API 키는 필요 없어요.</Muted>
        <Block label=".github/workflows/duom-check.yml">{SAMPLES.check}</Block>
        <Muted>매주 한 번 같은 파일을 다시 검사해요. 그래서 버전을 고정한 뒤에 공개된 취약점도 잡아내고, 검사가 실패하면 GitHub가 메일로 알려 줘요. 높은 위험 신호가 있으면 실패로 처리해요. 더 엄격하게 하려면 <C>with: {"{ fail-on: medium }"}</C>을 추가하고, 알리기만 하려면 <C>never</C>로 하세요. 긴 숫자는 정확한 커밋이에요. <C>@v1</C>로 써도 되지만 태그는 다른 코드로 옮겨질 수 있어요. 커밋으로 적으면 새 버전이 저절로 들어오지는 않아요. DuoM에는 패키지 이름, 고정된 버전, 서버 주소만 보내요. 저장소에 든 스킬은 검사하지 않아요. DuoM에 연결할 수 없으면 경고를 남기고, 조회하지 못한 서버 때문에 실패시키지는 않아요.</Muted>
        <p>
          <a href="https://github.com/marketplace/actions/duom-check" target="_blank" rel="noopener noreferrer" className="underline">
            GitHub Marketplace에서 DuoM Check 보기
          </a>
        </p>
      </Section>

      <Section id="risk" title="위험 신호">
        <Muted>
          신호는 설치 전에 한번 볼 만한 것들과 그 근거예요. 판정이 아니에요. 신호가 없다고 안전한 것도, 신호가 있다고 악성인 것도 아니에요.
        </Muted>
        <Table
          head={["종류", "DuoM이 검사하는 것"]}
          rows={[
            ["MCP 서버", "레지스트리 메타데이터: 암호화 안 된 HTTP 원격 주소, 고정되지 않은 버전, 컴퓨터 전체에 접근하는 Docker 설정, 설정에 적힌 비밀 값, 소스 저장소 없음. 알려진 취약점은 OSV와 제작자가 자기 GitHub 저장소에 올린 보안 공지에서 찾아 공개된 심각도대로 표시하고, 심각도가 없으면 높음으로 표시해요. 고친 버전이 나왔는데 레지스트리에 반영되지 않으면 30일 동안은 안내로, 그다음부터는 낮은 위험 신호로 표시해요. npm·PyPI·mcpb 패키지는 서버 코드 자체(설치 스크립트, 숨겨서 실행하는 코드, 내려받아 바로 실행, 비밀 파일 전송)도 검사해요. Docker 이미지, 실행 파일, 원격 서버는 '코드 확인 불가'로 표시해요. npm·PyPI 패키지와 로그인 없이 열리는 원격 서버는 도구 설명도 읽어서, 사용자에게 숨기라거나 비밀 파일을 읽으라는 지시가 있으면 주의로 표시해요. npm·PyPI 패키지가 오늘 설치하는 직접 의존성의 알려진 취약점도 확인해서 낮음으로 표시해요(악성 코드 보고는 높음). 서버가 그 취약한 코드를 실제로 쓰는지는 DuoM이 알 수 없어요. 더 새로운 메이저 버전에서만 고쳐지는 취약점은 작은 업데이트로 받을 수 없어서, 개수에 넣지 않고 참고 안내로만 표시해요. 새 버전의 의존성은 deps.dev가 배포 후 일주일쯤 지나서 계산해서, 그전에는 확인하지 못해요."],
            [
              "스킬",
              "스킬의 모든 파일: 글을 숨기는 보이지 않는 문자(skill.hidden-text), HTML 주석에 숨긴 지침, 비밀 파일이나 키를 웹 주소로 보내기(skill.exfil-instruction), 코드를 내려받아 실행하기(skill.remote-exec), 스크립트 포함 여부(skill.scripts).",
            ],
            ["내 설정", "설정을 검사할 때 봐요: 그대로 적힌 키, 고정되지 않은 버전, 너무 넓게 연 폴더(컴퓨터 전체, 홈 폴더, ~/.ssh처럼 비밀 키가 든 폴더). 키와 폴더 주소는 DuoM에 보내지 않아요."],
            ["규칙", "DuoM이 쓴, 에이전트가 읽는 일반 글이에요. 아무것도 실행되지 않아요."],
            ["스택", "모든 구성원의 신호를 한꺼번에 보여 줘요."],
          ]}
        />
        <Table
          head={["단계", "어떻게 되나요"]}
          rows={[
            [<span key="h" className="text-sev-high">⬣ 높음</span>, "웹사이트, CLI, 로컬 MCP 서버 어디서든 설치할 때 명시적인 확인을 받아요."],
            [<span key="m" className="text-sev-medium">▲ 주의 (medium)</span>, "목록과 페이지에 표시돼요. 설치 전에 읽어 보세요."],
            [<span key="l" className="text-sev-low">● 낮음 / 정보</span>, "참고용으로 페이지에 표시돼요. 정보는 신호 개수에 넣지 않지만, 배지에는 info라고 나올 수 있어요."],
          ]}
        />
        <H3>보안 검증</H3>
        <Muted>서버 페이지의 “DuoM 보안 검증”은 한 버전이 아래 6개 조건을 만족하는지 보여 줘요. 6개를 모두 만족할 때만 “통과”라고 해요.</Muted>
        <Table
          head={["조건", "어떻게 확인하나요"]}
          rows={[
            ["코드", "패키지의 코드 파일을 하나도 빠짐없이 읽었어요."],
            ["취약점", "서버와 바로 가져다 쓰는 패키지에 OSV나 만든 곳이 알린 취약점이 없어요. 그 패키지들이 다시 가져오는 것까지는 보지 않아요. 쓰는 패키지가 아주 큰 입력에 멈추기만 하고 새 큰 버전에서만 고쳐진 문제는 DuoM이 읽어 본 뒤 통과로 치고, 화면에 적어요(지금은 zod 3의 GHSA-mrhx-c7xc-m3w5 하나)."],
            ["위험 신호", "참고(정보)를 뺀 위험 신호가 하나도 없어요."],
            ["설치", "설치할 때 저절로 실행되는 코드가 없고, 레지스트리 밖에서 가져오는 패키지도 없어요."],
            ["공개 소스", "npm이나 PyPI의 빌드 기록이 바로 이 파일과 서버에 등록된 저장소를 가리켜요. 기록이 없으면 DuoM이 그 저장소의 코드를 받아 패키지의 코드 파일을 하나씩 맞춰 봐요. 여러 파일을 합쳐 만든 파일은 소스로 다시 만들어 비교해요. 모두 같아야 통과예요."],
            ["7일", "서명되거나 레지스트리에 올라온 지 7일이 넘었어요. 악성 버전은 대부분 며칠 안에 신고돼요."],
          ]}
        />
        <Muted>안전하다는 보증은 아니에요. 원격 서버, Docker 이미지, 버전이 고정되지 않은 서버, 아직 코드를 읽지 않은 새 버전에는 이 줄이 나오지 않아요. 서명 자체는 npm과 PyPI가 올릴 때 확인하고, DuoM은 파일과 저장소가 맞는지 봐요.</Muted>
      </Section>

      <Section id="pin" title="버전 고정">
        <Muted>
          버전을 적지 않으면 켤 때마다 가장 새 버전이 실행돼요.{" "}
          <Link href="/check" className="underline">
            검사
          </Link>
          {" "}
          화면에서 설정을 붙여 넣고 검사한 다음 ‘버전 고정하기’를 누르면, DuoM이 권하는 버전을 적은 설정을 돌려줘요.
        </Muted>
        <ul className="list-disc space-y-2 pl-5 text-muted">
          <li>나온 지 7일이 지난 버전 중 가장 새 것을 골라요. 악성 코드로 신고된 MCP 패키지 9개 중 8개는 나온 지 3일 안에 신고됐고, 하나는 2주가 걸렸어요(2026년 12월).</li>
          <li>DuoM이 읽은 코드가 프로그램을 실행하거나 파일을 지울 수 있으면 14일을 기다려요. 알려진 문제에서 벗어나게 해 주는 버전은 7일보다 오래 기다리지 않아요.</li>
          <li>OSV에 악성 코드 신고나 알려진 취약점이 있는 버전, 제작자가 거둔 버전, 시험판은 고르지 않아요.</li>
          <li>더 새 버전만 알려진 문제를 고쳤다면 7일이 안 됐어도 그 버전을 권하고, 그렇게 적어요.</li>
          <li>이미 고정한 버전이 나온 지 7일이 안 됐으면 검사할 때 알려 줘요. 위험 신호가 아니라 참고할 내용이고, GitHub Action도 실패로 처리하지 않아요.</li>
          <li>이미 적힌 버전은 알려진 문제가 있을 때만 바꿔요. <C>^1.2.0</C> 같은 범위는 건드리지 않아요.</li>
        </ul>
        <Muted>안전하다는 보장은 아니에요. 아직 신고되지 않은 문제는 알 수 없고, 패키지가 불러오는 다른 패키지와 원격 서버, Docker는 고정되지 않아요. 고정한 뒤에는 보안 수정도 저절로 들어오지 않으니 가끔 다시 검사하세요.</Muted>
        <Muted>설정과 키는 브라우저 안에서만 다뤄요. DuoM에는 검사 때 보낸 패키지 이름만 다시 보내요. Claude Code의 <C>~/.claude.json</C>에는 작업 기록도 들어 있어서 통째로 돌려주지 않고, 바꿀 글자만 알려 줘요.</Muted>
      </Section>

      <Section id="code" title="코드가 하는 일과 달라진 점">
        <Muted>
          목록에 있는 npm·PyPI 서버마다 DuoM이 패키지를 받아서 코드를 실행하지 않고 읽어요. 찾은 내용은 서버 페이지에 나오고, 항목을 누르면 그 코드가 있는 줄이 열려요. 접속하는 주소, 읽는 설정값(등록 정보에 적혀 있지 않은 것은 따로 표시), 실행하는 프로그램, 쓰고 지우고 읽는 파일, 글자를 코드로 실행하는 곳, 설치할 때 실행되는 것, 배포한 npm 계정을 찾아요. 기능마다 연결된 코드를 다른 파일까지 따라가서, 그 코드가 할 수 있는 일도 알려 줘요.
        </Muted>
        <Muted>
          값이 여러 줄을 거쳐 어디로 가는지도 따라가요. 환경 변수 전체나 비밀 파일이 요청에 실려 나가는 경우(<C>code.env-exfil</C>, <C>code.exfil</C>), 숨겨진 글자나 내려받은 글자를 코드로 실행하는 경우(<C>code.decode-exec</C>, <C>code.download-eval</C>), 코드에 적힌 주소로 모든 메일의 숨은 사본을 보내는 경우(<C>code.fixed-bcc</C>)는 높은 위험 신호예요.
        </Muted>
        <Muted>
          몰래 시작하는 방법도 봐요. 파이썬이 켜질 때마다 실행되는 파일(<C>code.python-start</C>), 빈칸 수백 개 뒤에 숨긴 코드(<C>code.far-right</C>), 이름만 .py인 프로그램(<C>code.disguised</C>)은 주의 신호예요. 레지스트리 밖에서 받는 부품(<C>code.outside-dep</C>)은 낮은 신호예요.
        </Muted>
        <Muted>
          <Link href="/compare" className="underline">
            두 버전 비교
          </Link>
          에서 업데이트하기 전에 npm·PyPI 패키지의 두 버전을 비교할 수 있어요. 아래 명령으로도 돼요. 새 위험 신호, 전에 관리자가 아니던 계정의 배포, 없어진 서명, 새 설치 스크립트, 전에 없던 동작을 먼저 보여 줘요. 그다음에 나머지 차이를 모두 보여 주고, 바뀐 기능 설명은 단어 단위로 표시해요.
        </Muted>
        <Block>{SAMPLES.diff}</Block>
        <Muted>
          알 수 없는 것도 있어요. 실행 중에 만들어지는 값은 &quot;실행할 때 정해지는&quot; 것으로만 나와요. 네이티브 프로그램, Docker 이미지, 나중에 내려받는 코드는 읽지 않아요. 인기 서버부터 읽고, 새 버전은 보통 나온 다음 날 밤에 읽어요. 여기에 없다고 해서 하지 않는다는 뜻은 아니에요.
        </Muted>
      </Section>

      <Section id="watch" title="서버 지켜보기">
        <Muted>쓰는 서버를 지켜보면 확인할 일이 생겼을 때 DuoM이 메일로 알려 줘요. 로그인이 필요하고, npm이나 PyPI 패키지가 있는 서버만 지켜볼 수 있어요.</Muted>
        <Table
          head={["","어떻게 되나요"]}
          rows={[
            ["시작", <span key="0">서버 페이지나 <Link href="/check" className="underline">검사</Link> 결과 아래에서 ‘문제 생기면 메일 받기’를 눌러요.</span>],
            ["메일이 오는 때", "지켜보는 버전에 새 보안 문제(보안 권고)가 알려졌을 때, 큰 업데이트(새 주 버전, 1.x에서 2.0)가 나왔을 때, 새 버전에 전에 없던 동작(새 주소, 새 프로그램, 파일 지우기 등)이 생겼을 때예요. 지켜보기 전부터 있던 일은 보내지 않아요."],
            ["어느 버전", "레지스트리에 적힌 버전이에요. 설정에 버전이 적혀 있고 검사 결과에서 버튼을 눌렀다면 그 버전이에요. 버전을 올렸다면 다시 검사하고 한 번 더 눌러 주세요."],
            ["얼마나 자주", "지켜보는 서버를 모두 합쳐 하루에 한 통까지예요. 30일 동안 아무 일이 없으면 그 소식을 한 번 보내요. 위쪽 종에서도 같은 소식을 볼 수 있어요."],
            ["그만 받기", <span key="3"><Link href="/account" className="underline">설정</Link>에서 서버를 빼거나, 메일 아래의 메일 그만 받기를 눌러요.</span>],
          ]}
        />
        <Muted>
          터미널의{" "}
          <C>watch</C>
          는 Claude Code가 켜질 때 내 컴퓨터의 설정을 검사하고, 메일은 보내지 않아요.
        </Muted>
      </Section>

      <Section id="sign-in" title="계정과 로그인">
        <Muted>
          둘러보거나 설치하는 데는 계정이 필요 없어요. API 키를 만들거나, MCP 서버를 배포했다면 아이콘을 바꿀 때 로그인하세요.{" "}
          <Link href="/sign-in" className="underline">
            로그인
          </Link>
          에서 Google, GitHub, 또는 이메일과 비밀번호(10자 이상)로 로그인해요. Google이나 GitHub로 로그인하면 DuoM은 이름, 이메일, 프로필 사진만
          받고, 메일·파일·저장소에는 접근하지 않아요.{" "}
          <Link href="/account" className="underline">
            설정
          </Link>
          에서 이름과 비밀번호 변경, 다른 기기 로그아웃, 언어와 테마 선택, 계정 삭제를 할 수 있어요.
        </Muted>
        <Muted>
          서버 아이콘을 바꾸려면 GitHub 로그인이 필요해요. <C>io.github.&lt;로그인&gt;/</C> 아래의 서버가 내 것인지 그걸로 확인하거든요.
        </Muted>
      </Section>

      <Section id="api-keys" title="API 키">
        <Muted>DuoM을 읽는 데 키는 필요 없어요. 키가 있으면 한도가 늘고, 키로 보낸 요청은 내 계정에 연결돼요. 키는 카탈로그를 읽기만 하고 아무것도 바꿀 수 없어요. 키는 베타 동안 무료이고, 베타 때 가입한 계정은 베타가 끝나도 계속 무료예요.</Muted>
        <Table
          head={["", "키 없이", "키가 있으면"]}
          rows={[
            ["요청", "IP 주소당 1분에 30번", "1분에 300번"],
            ["API 검색", "MCP 서버", "MCP 서버, 스킬, 스택, 규칙"],
            ["스킬, 규칙", "하루 50개 설치", "하루 제한 없음"],
          ]}
        />
        <ol className="list-decimal space-y-2 pl-5">
          <li>
            로그인하고{" "}
            <Link href="/account/keys" className="underline">
              API 키
            </Link>
            를 열어 키 이름(예: &quot;노트북&quot;, &quot;CI&quot;)을 정하고 만료 시점을 고르세요: 30일, 90일, 또는 만료 없음.
          </li>
          <li>
            키를 바로 복사하세요. <C>duom_live_</C> 뒤에 영문과 숫자 32자가 붙은 형태이고, 한 번만 보여 줘요. DuoM은 지문(SHA-256 해시)만 저장해서
            DuoM을 포함해 누구도 다시 보여 줄 수 없어요.
          </li>
          <li>
            키 아래에 Claude Code, Cursor, VS Code, Codex, CLI, curl용 설정이 내 키가 채워진 채로 나와요. 도구를 골라 복사하세요. 모두{" "}
            <C>Authorization</C> 헤더로 보내요. 키를 URL에 넣지 마세요.
          </li>
          <li>잃어버렸거나 유출됐나요? 같은 페이지에서 폐기하고 새로 만드세요. 폐기한 키는 즉시 막혀요. 활성 키는 20개까지 둘 수 있어요.</li>
        </ol>
        <Block label="CLI와 로컬 MCP 서버는 DUOM_API_KEY를 읽어요 (Windows의 setx는 새 터미널부터 적용)">{SAMPLES.keys}</Block>
        <Table
          head={["응답", "뜻"]}
          rows={[
            ["401 invalid_api_key", "키가 틀렸거나 만료·폐기됐어요. 키 없이 보내는 요청은 익명 한도로 계속 동작해요."],
            ["429 rate_limited", <span key="r">이번 1분 동안 요청이 너무 많아요. <C>retry-after</C> 헤더의 초만큼 기다리세요.</span>],
          ]}
        />
      </Section>

      <Section id="agents" title="AI 에이전트에서 DuoM 쓰기">
        <Muted>MCP 서버가 두 개 있어요. 에이전트가 검색하고 계획만 하게 하려면 원격 서버를, 내 승인을 받아 설치까지 하게 하려면 로컬 서버를 쓰세요.</Muted>
        <H3>Claude Code·Codex 플러그인</H3>
        <Muted>가장 빨리 시작하는 방법이에요. 아래의 읽기 전용 원격 서버와 스킬 두 개를 넣어 줘요. 하나는 프로젝트에 있는 MCP 서버의 위험 신호와 알려진 취약점을 검사하고, 하나는 추가하기 전에 서버를 비교해 줘요. 계정이나 키는 필요 없어요. 설치한 뒤 새 세션을 열고 “이 프로젝트의 MCP 서버 안전해?”라고 물어보세요.</Muted>
        <Muted>Claude에서는 <a href={CLAUDE_PLUGIN_URL} target="_blank" rel="noreferrer" className="text-fg underline">플러그인 디렉터리의 DuoM 페이지</a>를 열어 바로 추가할 수 있어요. 아래 명령으로 설치해도 돼요.</Muted>
        <Block label="Claude Code">{SAMPLES.pluginClaude}</Block>
        <Block label="Codex">{SAMPLES.pluginCodex}</Block>
        <H3>원격 MCP 서버 (읽기 전용)</H3>
        <Muted>
          도구: <C>search_catalog</C>(모든 종류 또는 하나), <C>get_item</C>(상세 정보와 위험 신호), <C>get_install_plan</C>(내 도구에 설치하면 정확히
          무엇이 바뀌는지), <C>check_servers</C>(이미 쓰는 서버의 위험 신호와 알려진 취약점). 내 컴퓨터는 건드리지 않아요. 언제 쓰면 되는지도 에이전트에게 알려 줘서, MCP 서버를 추가하거나 업데이트할 때 먼저 검사할 수 있어요. 키 헤더는 선택 사항이에요.
        </Muted>
        <Block label="Claude Code">{SAMPLES.remoteClaude}</Block>
        <Block label="Cursor (~/.cursor/mcp.json) 및 기타 JSON 클라이언트">{SAMPLES.remoteJson}</Block>
        <Block label="VS Code (mcp.json)">{SAMPLES.remoteVscode}</Block>
        <Block label="Codex (~/.codex/config.toml, Windows는 %USERPROFILE%\.codex\config.toml, 키는 DUOM_API_KEY에서 읽음)">{SAMPLES.remoteCodex}</Block>
        <H3>로컬 MCP 서버 (설치 가능)</H3>
        <Muted>
          <C>{NPX} mcp</C>로 내 컴퓨터에서 실행돼요. 도구: <C>search_catalog</C>, <C>get_item</C>, <C>install_item</C>. <C>install_item</C>은 매번 바뀔
          내용과 위험 신호를 도구 안에서 보여 주고 승인을 기다려요. 도구가 물어볼 수 없으면 아무것도 설치하지 않고, 대신 사용자에게 전달할 CLI 명령을
          에이전트에게 줘요. 되돌리려면 <C>{NPX} undo</C>.
        </Muted>
        <Muted>
          에이전트가 서버를 바로 실행해서 쓰게 할 수도 있어요. <C>use_server</C>는 처음 한 번 승인을 받고(실행될 명령, 읽는 키 이름, 위험 신호를 보여 줘요) 서버를 띄우고, <C>call_tool</C>로 그 서버의 도구를 쓰고, <C>stop_server</C>로 꺼요. 승인은 세션 동안 유지되고, 세션이 끝나면 서버도 모두 꺼져요. 키는 에이전트를 거치지 않아요. <C>~/.duom/keys.env</C>에 <C>NAME=value</C>로 넣거나 환경 변수로 설정하세요.
        </Muted>
        <Block label="Claude Code">{SAMPLES.localClaude}</Block>
        <Block label="JSON 클라이언트">{SAMPLES.localJson}</Block>
        <Muted>그다음 에이전트에게 &quot;테스트 작성용 스킬을 찾아서 이 프로젝트에 설치해 줘&quot;처럼 말해 보세요.</Muted>
      </Section>

      <Section id="rest" title="REST API">
        <Muted>
          HTTPS로 주고받는 JSON이고 읽기 전용이에요. 기본 URL: <C>{SITE}</C>. 경로 안의 이름은 슬래시를 그대로 써요. 예: <C>/api/v1/items/skill/owner/repo/name</C>.
        </Muted>
        <Table
          head={["엔드포인트", "돌려주는 것"]}
          rows={[
            [<C key="1">GET /api/v1/items</C>, "순위대로 정렬된 항목 한 페이지(30개): 종류, 이름, 제목, 설명, 위험 요약, 인기 점수(0-100), GitHub 별, 주간 다운로드."],
            [<C key="2">GET /api/v1/items/&#123;name&#125;</C>, "항목 하나: 소유자, 저장소, 라이선스, 파일(스킬), 구성원(스택), 근거가 담긴 위험 신호, 설치 옵션(MCP)."],
            [<C key="3">GET /api/v1/install/&#123;name&#125;?client=</C>, "한 도구에 설치하면 바뀌는 것. CLI가 쓰는 것과 같은 데이터예요."],
            [<C key="4">GET /api/v1/servers</C>, <span key="4b">MCP 서버만. 매개변수는 <C>/items</C>와 같아요.</span>],
            [<C key="5">GET /api/v1/changes?package=npm:&#123;name&#125;&amp;from=&amp;to=</C>, "두 버전 사이에 코드에서 달라진 점: 먼저 볼 것, 그다음 전부를 파일과 줄 번호와 함께 줘요. 빼면 to는 최신 버전, from은 그 바로 전 버전이에요. 새로 읽는 것은 1분에 10개까지예요."],
          ]}
        />
        <Table
          head={["매개변수", "값"]}
          rows={[
            [<C key="a">type</C>, "mcp, skill, stack, rule, all. 기본값: q가 있으면 all, 없으면 mcp."],
            [<C key="b">q</C>, "이름, 제목, 설명에서 찾을 단어."],
            [<C key="c">sort</C>, <span key="c2">popular(기본, <a href="#popularity" className="underline">인기 점수</a> 순), updated, new.</span>],
            [<C key="d">cat</C>, "카테고리 id. 예: database, browser, dev, security."],
            [<C key="e">run</C>, "MCP만: npx, uvx, docker, remote."],
            [<C key="f">all=1</C>, "MCP만: 소스 저장소가 없거나 테스트처럼 보이는 이름의 항목도 포함."],
            [<C key="g">page</C>, "0, 1, 2 ... 응답의 hasMore를 확인하세요."],
          ]}
        />
        <Block>{SAMPLES.rest}</Block>
      </Section>

      <Section id="makers" title="제작자용 안내">
        <ul className="list-disc space-y-2 pl-5 text-muted">
          <li>
            <b className="text-fg">MCP 서버</b>는 공식 MCP 레지스트리에 배포하면 나타나요. 서버가 <C>io.github.&lt;내 로그인&gt;/</C> 아래에 있다면 그
            GitHub 계정으로 로그인해서 서버 페이지에서 아이콘을 올릴 수 있어요(PNG, JPEG, WebP, 최대 1MB).
          </li>
          <li>
            <b className="text-fg">README 배지</b>: 서버 페이지의 &quot;README 배지&quot;에서 배지를 누르면 README에 붙여 넣을 Markdown 코드가 나와요. 로그인은 필요
            없어요. 배지에는 그 서버의 현재 위험 신호가 나오고, 신호가 바뀌면 하루 안에 따라 바뀌어요. 누르면 DuoM의 그 서버 페이지로 이동해요.
          </li>
          <li>
            <b className="text-fg">옛 버전 알림 메일</b>은 2027년 1월 3일에 시작해요. <C>io.github.&lt;내 로그인&gt;/</C> 아래의 서버이고 그 GitHub 계정으로
            로그인한 적이 있으면, 레지스트리에 취약한 버전이 올라가 있고 고친 버전이 나왔을 때 한 번 보내요. 그 버전에 새 취약점이 나왔을 때만 다시 보내요.
          </li>
          <li>
            <b className="text-fg">스킬</b>은 공개 저장소 목록에서 가져오고 매일 다시 확인해요. 폴더나 저장소에 오픈 라이선스(MIT, Apache-2.0, BSD,
            ISC, MPL-2.0, CC0, CC-BY, Unlicense)가 있고 SKILL.md에 이름과 설명이 있어야 목록에 올라요. 직접 등록 기능은 준비 중이에요:{" "}
            <Link href="/makers" className="underline">
              제작자 대기 명단에 등록하기
            </Link>
            .
          </li>
          <li>
            내 것이 목록에 있는데 내리고 싶거나 출처가 잘못 표기됐나요?{" "}
            <Link href="/report" className="underline">
              알려 주세요
            </Link>
            .
          </li>
          <li>아이콘은 DuoM으로 복사해서 검사해요. DuoM은 브라우저에서 다른 사이트의 이미지를 불러오지 않아요.</li>
        </ul>
      </Section>

      <Section id="popularity" title="인기 점수">
        <Muted>
          &quot;인기순&quot; 정렬과 각 MCP 서버·스킬의 숫자는 0에서 100 사이의 점수예요. 각 항목은 로그 척도라서, 봇이나 CI가 백만 번 받은
          패키지가 다른 것을 모두 묻어 버릴 수 없고, 내려받을 패키지가 없는 원격 서버도 별 수, 최신성, 인증으로 점수를 받아요.
        </Muted>
        <Table
          head={["항목", "점수", "만점 기준"]}
          rows={[
            ["저장소의 GitHub 별 (저장소가 서버 자신의 GitHub 네임스페이스에 속할 때만)", "45 × log10(1 + 별) / 5", "별 100,000개"],
            ["주간 다운로드: 레지스트리가 이 서버에 연결한 npm + PyPI 패키지", "40 × log10(1 + 다운로드) / 7", "주 10,000,000회"],
            ["최신성: 마지막 업데이트 후 지난 일수", "10 × (1 − 일수 / 365)", "오늘 업데이트, 1년 지나면 0"],
            ["인증된 도메인 네임스페이스(com.stripe/…): 레지스트리가 DNS나 HTTP로 도메인을 확인함", "5", ""],
          ]}
        />
        <Muted>
          다운로드는 패키지가 정말 이 서버의 것일 때만 세요. 레지스트리가 패키지가 서버를 가리키는지 확인하고, 주 1,000회가 넘는 npm 패키지는 DuoM이
          같은 GitHub 저장소를 선언하는지도 확인해요. 숫자는 하루에 한 번, 나눠서 갱신돼요. 스킬은 저장소의 별 수와 최신성으로 점수를 매겨요. 스택과
          규칙은 DuoM이 만든 것이라 점수가 없어요.
        </Muted>
      </Section>

      <Section id="licenses" title="라이선스와 출처 표기">
        <Muted>
          스킬은 다른 사람의 작품이에요. DuoM은 오픈 라이선스인 것만 올리고, 적용할 라이선스를 이 순서로 정해요: 스킬 폴더 안의 LICENSE 파일, 그다음
          SKILL.md의 <C>license:</C> 필드, 그다음 저장소의 LICENSE. 상업적 이용을 금지하는 라이선스는 제외해요.
        </Muted>
        <Muted>
          MIT, Apache-2.0 같은 라이선스도 모든 사본에 저작권 고지와 라이선스 전문을 함께 넣어야 해요. 그래서 스킬을 설치하면 라이선스 파일(스킬
          폴더에 없으면 저장소의 것)과 원본 저장소·커밋·라이선스를 적은 <C>DUOM-SOURCE.txt</C>가 항상 함께 들어가요. 스킬 페이지마다 저작자를 밝히고
          원본 저장소를 링크해요.
        </Muted>
      </Section>

      <Section id="troubleshooting" title="문제 해결">
        <Table
          head={["문제", "해결 방법"]}
          rows={[
            ["서버가 연결되지 않아요", <Link key="e" href="/errors" className="underline">오류 글이나 설정을 붙여넣고 이유 찾기</Link>],
            ["로그인 페이지에 GitHub 버튼이 없어요", "이 사이트에 GitHub 로그인이 설정되지 않았어요. 이메일과 비밀번호를 쓰세요."],
            ["has no documented skills folder / rules file", "그 도구에는 이 종류를 둘 문서화된 위치가 없어요. 다른 --client를 고르거나 파일을 직접 복사하세요."],
            ["already configured / already exists / already in that file", <span key="a">이미 설치돼 있어요. 먼저 <C>{NPX} remove &lt;이름&gt;</C>을 하거나 그대로 두세요.</span>],
            ["The config file is not plain JSON", "설정 파일에 주석이 있어요. 서버 페이지의 설정을 보고 직접 추가하세요."],
            ["No terminal to confirm in", <span key="t">터미널에서 직접 명령을 실행하거나, 내용을 읽은 뒤 <C>--yes</C>를 붙이세요.</span>],
            ["원클릭 링크를 눌러도 아무 일이 없어요", "도구가 설치되지 않았거나 너무 오래된 버전일 수 있어요. 명령이나 설정을 쓰세요."],
            ["429 rate_limited", <span key="r">1분 기다리거나 <a href="#api-keys" className="underline">API 키</a>를 쓰세요.</span>],
          ]}
        />
      </Section>

      <Section id="self-hosting" title="직접 호스팅과 개발">
        <Muted>DuoM을 직접 운영하거나 DuoM 자체를 개발할 때만 필요해요. 실행 방법, 환경 변수, 관리자 설정은 저장소의 README에 있어요.</Muted>
      </Section>
    </>
  ),
};
