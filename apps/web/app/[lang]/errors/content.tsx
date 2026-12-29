// The articles under /errors/<slug>, in Korean and English (Japanese and Chinese readers get the English text with a note).
// What each mistake prints was tried with Claude Code 2.1.358 on Windows on 2026-12-29. Claude Desktop's menus and log folders:
// https://modelcontextprotocol.io/docs/develop/connect-local-servers. MCP_TIMEOUT: https://code.claude.com/docs/en/mcp.
import Link from "next/link";
import type { ReactNode } from "react";
import { Block } from "../docs/parts";
import { Table } from "../guides/parts";

type Article = { title: string; description: string; body: ReactNode };
export type ErrorGuide = { slug: string; error: string; en: Article; ko: Article };

const Try = ({ ko = false }: { ko?: boolean }) => (
  <p>
    <Link href={ko ? "/ko/errors" : "/errors"} className="text-fg underline">
      {ko ? "오류 글이나 설정을 붙여넣고 이유 찾기" : "Paste the error or your config and find out why"}
    </Link>
  </p>
);

const closed: ErrorGuide = {
  slug: "mcp-error-32000",
  error: "MCP error -32000: Connection closed",
  ko: {
    title: "MCP error -32000: Connection closed 해결하는 법",
    description: "서버가 켜지자마자 꺼졌다는 뜻이에요. 진짜 이유를 보는 방법과, 같은 오류가 나는 실수 8가지를 정리했어요.",
    body: (
      <>
        <p>서버 프로그램이 켜지자마자 꺼졌다는 뜻이에요. 이 글에는 이유가 없어요. 그래서 먼저 진짜 이유를 봐야 해요.</p>
        <Try ko />
        <h2>진짜 이유 보기</h2>
        <p>설정에 있는 명령을 터미널에서 직접 실행하세요. command와 args를 한 줄로 이으면 돼요.</p>
        <Block>{"npx -y @modelcontextprotocol/server-filesystem <allowed_directory>"}</Block>
        <p>이 명령은 이렇게 답해요. 폴더 자리를 채우지 않아서 꺼진 거예요.</p>
        <Block>{"Error: None of the specified directories are accessible"}</Block>
        <p>아무 말 없이 기다리고 있으면 서버는 정상이에요. Ctrl+C로 끄세요. 그럴 때는 설정 파일을 봐야 해요.</p>
        <h2>같은 오류가 나는 실수 8가지</h2>
        <p>Claude Code에 하나씩 넣어 봤어요. 모두 똑같이 Connection closed라고만 나왔어요.</p>
        <Table
          head={["실수", "고치는 법"]}
          rows={[
            [<><code>{"<allowed_directory>"}</code> 같은 자리를 그대로 둠</>, "내 폴더의 전체 경로나 내 값으로 바꾸기"],
            ["없는 패키지 이름", "철자 확인하기. AI가 지어낸 이름일 수도 있어요"],
            ["없는 버전", "버전을 지우거나 있는 버전으로 바꾸기"],
            ["Node.js나 uv가 없음", "npx는 Node.js, uvx는 uv 설치하기"],
            [<>명령을 <code>command</code>에 통째로 넣음</>, <><code>command</code>에는 프로그램 이름만, 나머지는 <code>args</code>에 넣기</>],
            [<>주소를 <code>command</code>에 넣음</>, <><code>url</code>에 넣기</>],
            ["API 키가 비어 있음", "서비스에서 키를 받아 넣기"],
            [<>파일 경로가 틀리거나 <code>~</code>로 시작함</>, "전체 경로로 적기"],
          ]}
        />
        <h2>설정이 맞는데도 계속 나면</h2>
        <p>npx가 패키지를 내려받다가 끊겼을 수 있어요. 명령을 직접 실행했을 때 Cannot find module과 _npx라는 글자가 같이 보이면 이 경우예요. 아래 폴더를 지우고 다시 켜면 새로 받아요.</p>
        <Block label="Windows">{"%LocalAppData%\\npm-cache\\_npx"}</Block>
        <Block label="Mac, Linux">{"~/.npm/_npx"}</Block>
        <h2>Claude 데스크톱 앱이라면</h2>
        <p>서버마다 기록이 남아요. mcp-server-서버이름.log 파일을 열면 서버가 마지막에 남긴 글이 있어요.</p>
        <Table head={["시스템", "폴더"]} rows={[["Windows", <code key="w">{"%APPDATA%\\Claude\\logs"}</code>], ["Mac", <code key="m">~/Library/Logs/Claude</code>]]} />
      </>
    ),
  },
  en: {
    title: "MCP error -32000: Connection closed. What it means and how to fix it",
    description: "The server stopped right after it started. How to see the real reason, and eight mistakes that all print this same message.",
    body: (
      <>
        <p>The server program stopped right after it started. The message never says why, so the first step is to see the real reason.</p>
        <Try />
        <h2>See the real reason</h2>
        <p>Run the command from your config yourself in a terminal: command and args on one line.</p>
        <Block>{"npx -y @modelcontextprotocol/server-filesystem <allowed_directory>"}</Block>
        <p>This one answers as below. The place for the folder was never filled in, so the server stops.</p>
        <Block>{"Error: None of the specified directories are accessible"}</Block>
        <p>If it just sits there waiting, the server is fine. Stop it with Ctrl+C and look at the config file instead.</p>
        <h2>Eight mistakes with this same message</h2>
        <p>We put each of these into Claude Code. All of them printed only Connection closed.</p>
        <Table
          head={["Mistake", "Fix"]}
          rows={[
            [<>A place like <code>{"<allowed_directory>"}</code> left as it is</>, "Write the full path of your folder, or your own value"],
            ["A package that does not exist", "Check the spelling. An AI may have made the name up"],
            ["A version that does not exist", "Remove the version, or use one that exists"],
            ["Node.js or uv is not installed", "npx comes with Node.js, uvx with uv"],
            [<>The whole command inside <code>command</code></>, <>Only the program goes into <code>command</code>, the rest into <code>args</code></>],
            [<>A web address inside <code>command</code></>, <>Put it into <code>url</code></>],
            ["An empty API key", "Get the key from the service and put it in"],
            [<>A wrong file path, or one that starts with <code>~</code></>, "Write the full path"],
          ]}
        />
        <h2>When the config is right and it still happens</h2>
        <p>npx may have been cut off while it downloaded the package. When you run the command yourself and see both Cannot find module and _npx, that is it. Delete this folder and start again: npx downloads it anew.</p>
        <Block label="Windows">{"%LocalAppData%\\npm-cache\\_npx"}</Block>
        <Block label="Mac, Linux">{"~/.npm/_npx"}</Block>
        <h2>In the Claude desktop app</h2>
        <p>Each server has its own log. Open mcp-server-NAME.log to read the last thing the server said.</p>
        <Table head={["System", "Folder"]} rows={[["Windows", <code key="w">{"%APPDATA%\\Claude\\logs"}</code>], ["Mac", <code key="m">~/Library/Logs/Claude</code>]]} />
      </>
    ),
  },
};

const enoent: ErrorGuide = {
  slug: "spawn-npx-enoent",
  error: "spawn npx ENOENT",
  ko: {
    title: "spawn npx ENOENT 해결하는 법",
    description: "AI 도구가 npx를 찾지 못했다는 뜻이에요. Node.js 확인, 다시 켜기, 전체 경로 적기 순서로 고쳐요.",
    body: (
      <>
        <p>AI 도구가 서버를 켜는 프로그램 npx를 찾지 못했다는 뜻이에요. npx는 Node.js를 설치하면 함께 들어와요.</p>
        <Try ko />
        <h2>1. Node.js가 있는지 보기</h2>
        <Block>{"node -v"}</Block>
        <p>
          버전이 나오면 2번으로 가세요. 명령을 찾을 수 없다고 나오면 <a href="https://nodejs.org/en/download" target="_blank" rel="noopener noreferrer" className="text-fg underline">nodejs.org</a>에서 LTS 버전을 설치하세요.
        </p>
        <h2>2. AI 도구를 완전히 끄고 다시 켜기</h2>
        <p>켜져 있던 앱은 새로 설치한 프로그램을 몰라요. 창만 닫지 말고 앱을 완전히 종료한 뒤 다시 여세요.</p>
        <h2>3. 그래도 안 되면</h2>
        <h3>Windows</h3>
        <p>npx를 바로 켜지 못하는 도구가 있어요. cmd를 거치게 바꾸세요. 지금의 Claude Code는 바꾸지 않아도 돼요(2.1.358에서 확인).</p>
        <Block>{'"command": "cmd",\n"args": ["/c", "npx", "-y", "패키지-이름"]'}</Block>
        <h3>Mac, Linux</h3>
        <p>터미널에서는 되는데 앱에서만 안 되면, 앱이 npx의 위치를 모르는 거예요. 위치를 찾아서 command에 전체 경로로 적으세요.</p>
        <Block>{"which npx"}</Block>
        <p>nvm으로 Node.js를 설치했다면 이런 일이 많아요. 그때는 nodejs.org의 설치 파일로 하나 더 설치하는 편이 쉬워요.</p>
        <h2>spawn uvx ENOENT도 같아요</h2>
        <p>
          uvx는 uv에 들어 있어요. <a href="https://docs.astral.sh/uv/getting-started/installation/" target="_blank" rel="noopener noreferrer" className="text-fg underline">uv를 설치</a>하고 AI 도구를 다시 켜세요.
        </p>
      </>
    ),
  },
  en: {
    title: "spawn npx ENOENT in an MCP server: how to fix it",
    description: "Your AI tool cannot find npx. Check Node.js, restart the tool, then give the full path.",
    body: (
      <>
        <p>Your AI tool cannot find npx, the program that starts the server. npx comes with Node.js.</p>
        <Try />
        <h2>1. Check that Node.js is there</h2>
        <Block>{"node -v"}</Block>
        <p>
          If it prints a version, go to step 2. If the command is not found, install the LTS version from{" "}
          <a href="https://nodejs.org/en/download" target="_blank" rel="noopener noreferrer" className="text-fg underline">nodejs.org</a>.
        </p>
        <h2>2. Quit your AI tool completely and open it again</h2>
        <p>An app that was already open does not know about a program you installed since. Closing the window is not enough.</p>
        <h2>3. Still the same?</h2>
        <h3>Windows</h3>
        <p>Some tools cannot start npx directly. Start it through cmd. The current Claude Code does not need this (tried with 2.1.358).</p>
        <Block>{'"command": "cmd",\n"args": ["/c", "npx", "-y", "package-name"]'}</Block>
        <h3>Mac, Linux</h3>
        <p>If it works in a terminal but not in the app, the app does not know where npx is. Find it and write the full path into command.</p>
        <Block>{"which npx"}</Block>
        <p>This is common when Node.js was installed with nvm. Installing it once more from nodejs.org is then the easier way.</p>
        <h2>spawn uvx ENOENT is the same</h2>
        <p>
          uvx comes with uv. <a href="https://docs.astral.sh/uv/getting-started/installation/" target="_blank" rel="noopener noreferrer" className="text-fg underline">Install uv</a> and restart your AI tool.
        </p>
      </>
    ),
  },
};

const missing: ErrorGuide = {
  slug: "claude-desktop-not-showing",
  error: "Claude Desktop",
  ko: {
    title: "클로드 데스크톱에 MCP가 안 보일 때",
    description: "설정을 넣었는데 Claude 앱에 MCP 서버가 나타나지 않을 때 볼 네 가지를 순서대로 정리했어요.",
    body: (
      <>
        <p>설정을 넣었는데 Claude 앱에 서버가 나타나지 않으면, 이 순서로 보세요.</p>
        <Try ko />
        <h2>1. 앱이 읽는 파일이 맞는지 보기</h2>
        <p>파일을 직접 찾지 말고, Claude 앱에서 설정(Settings) &gt; 개발자(Developer) &gt; 설정 편집(Edit Config)을 누르세요. 그때 열리는 파일이 앱이 읽는 파일이에요.</p>
        <h2>2. 파일을 바르게 적었는지 보기</h2>
        <p>쉼표 하나만 틀려도 앱은 서버를 하나도 읽지 못해요. 서버는 mcpServers 안에 있어야 해요.</p>
        <Block>{'{\n  "mcpServers": {\n    "context7": {\n      "command": "npx",\n      "args": ["-y", "@upstash/context7-mcp"]\n    }\n  }\n}'}</Block>
        <p>
          <Link href="/ko/errors" className="text-fg underline">파일 내용을 붙여넣으면</Link> 어디가 틀렸는지 찾고, 고친 파일을 드려요. 키는 이 브라우저 밖으로 나가지 않아요.
        </p>
        <h2>3. 앱을 완전히 끄고 다시 켜기</h2>
        <p>창을 닫아도 앱은 뒤에서 계속 켜져 있어요. Windows에서는 화면 오른쪽 아래의 Claude 아이콘을 오른쪽 클릭해서 종료하고, Mac에서는 Cmd+Q를 누르세요.</p>
        <h2>4. 기록 읽기</h2>
        <p>서버가 보이는데 실패했다고 나오면 mcp-server-서버이름.log 파일에 이유가 있어요.</p>
        <Table head={["시스템", "폴더"]} rows={[["Windows", <code key="w">{"%APPDATA%\\Claude\\logs"}</code>], ["Mac", <code key="m">~/Library/Logs/Claude</code>]]} />
      </>
    ),
  },
  en: {
    title: "MCP server not showing up in Claude Desktop",
    description: "You added the config, but the server does not appear in the Claude app. Four things to check, in order.",
    body: (
      <>
        <p>You added the config, but the server does not appear in the Claude app. Check these in order.</p>
        <Try />
        <h2>1. Is it the file the app reads?</h2>
        <p>Do not look for the file yourself. In the Claude app, open Settings &gt; Developer &gt; Edit Config. The file that opens is the one the app reads.</p>
        <h2>2. Is the file written correctly?</h2>
        <p>One wrong comma, and the app reads none of the servers. They have to be inside mcpServers.</p>
        <Block>{'{\n  "mcpServers": {\n    "context7": {\n      "command": "npx",\n      "args": ["-y", "@upstash/context7-mcp"]\n    }\n  }\n}'}</Block>
        <p>
          <Link href="/errors" className="text-fg underline">Paste the file</Link> to see what is wrong and get it back fixed. Your keys do not leave this browser.
        </p>
        <h2>3. Quit the app completely and open it again</h2>
        <p>Closing the window leaves the app running. On Windows, right-click the Claude icon at the bottom right of the screen and quit. On a Mac, press Cmd+Q.</p>
        <h2>4. Read the log</h2>
        <p>If the server is listed but failed, the reason is in mcp-server-NAME.log.</p>
        <Table head={["System", "Folder"]} rows={[["Windows", <code key="w">{"%APPDATA%\\Claude\\logs"}</code>], ["Mac", <code key="m">~/Library/Logs/Claude</code>]]} />
      </>
    ),
  },
};

const json: ErrorGuide = {
  slug: "config-not-valid-json",
  error: "MCP config is not a valid JSON",
  ko: {
    title: "MCP 설정 파일 JSON 오류 고치기",
    description: "쉼표, 괄호, 따옴표, Windows 경로. MCP 설정 파일에서 자주 틀리는 여섯 가지와 고치는 법이에요.",
    body: (
      <>
        <p>설정 파일에 틀린 글자가 있어서 파일 전체를 읽지 못했다는 뜻이에요. 그 파일에 있는 서버는 하나도 켜지지 않아요.</p>
        <p>
          <Link href="/ko/errors" className="text-fg underline">파일 내용을 붙여넣으면</Link> 고친 파일을 바로 드려요. 키는 이 브라우저 밖으로 나가지 않아요.
        </p>
        <h2>자주 틀리는 여섯 가지</h2>
        <Table
          head={["틀린 곳", "고치는 법"]}
          rows={[
            [<>마지막 항목 뒤의 쉼표: <code>{"},}"}</code></>, "마지막 쉼표 지우기"],
            [<><code>{"// 메모"}</code></>, "지우기. VS Code는 읽지만 Claude Code는 못 읽어요"],
            ["서버와 서버 사이에 쉼표가 없음", <>앞 서버의 <code>{"}"}</code> 뒤에 쉼표 넣기</>],
            [<><code>{'{ "mcpServers": … }'}</code>를 두 번 붙여넣음</>, "하나로 합치기. 두 번째 서버를 첫 번째 mcpServers 안으로 옮기기"],
            ["둥근 따옴표 “ ”", <>곧은 따옴표 <code>{'"'}</code>로 바꾸기. 메신저나 문서에서 복사하면 자주 바뀌어요</>],
            [<><code>{'"C:\\Users\\me"'}</code></>, <><code>{'"C:\\\\Users\\\\me"'}</code>처럼 두 번 적거나 <code>{'"C:/Users/me"'}</code>로 적기</>],
          ]}
        />
        <h2>오류 없이 틀리는 경우도 있어요</h2>
        <p>
          <code>{'"G:\\test\\new"'}</code>는 오류가 나지 않아요. 그런데 <code>\t</code>는 탭, <code>\n</code>은 줄바꿈으로 읽혀서 없는 폴더가 돼요. Windows 경로는 늘 <code>\\</code>로 적으세요.
        </p>
      </>
    ),
  },
  en: {
    title: "MCP config is not a valid JSON: six mistakes and their fixes",
    description: "Commas, brackets, quotes and Windows paths: the six things that go wrong in MCP config files, and how to fix each.",
    body: (
      <>
        <p>One wrong character, and the whole file cannot be read. None of the servers in it start.</p>
        <p>
          <Link href="/errors" className="text-fg underline">Paste the file</Link> and get it back fixed. Your keys do not leave this browser.
        </p>
        <h2>The six usual mistakes</h2>
        <Table
          head={["Mistake", "Fix"]}
          rows={[
            [<>A comma after the last item: <code>{"},}"}</code></>, "Remove that comma"],
            [<><code>{"// a note"}</code></>, "Remove it. VS Code reads notes, Claude Code does not"],
            ["No comma between two servers", <>Put one after the first server&apos;s <code>{"}"}</code></>],
            [<><code>{'{ "mcpServers": … }'}</code> pasted twice</>, "Make it one: move the second server into the first mcpServers"],
            ["Curly quotes “ ”", <>Use straight ones <code>{'"'}</code>. Chat apps and documents often change them</>],
            [<><code>{'"C:\\Users\\me"'}</code></>, <>Write <code>{'"C:\\\\Users\\\\me"'}</code> or <code>{'"C:/Users/me"'}</code></>],
          ]}
        />
        <h2>One mistake prints no error</h2>
        <p>
          <code>{'"G:\\test\\new"'}</code> is accepted. But <code>\t</code> is read as a tab and <code>\n</code> as a line break, so the folder does not exist. Always write <code>\\</code> in a Windows path.
        </p>
      </>
    ),
  },
};

const timeout: ErrorGuide = {
  slug: "mcp-error-32001-timeout",
  error: "MCP error -32001: Request timed out",
  ko: {
    title: "MCP error -32001: Request timed out 해결하는 법",
    description: "서버가 제시간에 답하지 않았다는 뜻이에요. 첫 실행이 느린 경우와 설정 실수를 나눠서 고쳐요.",
    body: (
      <>
        <p>서버가 제시간에 답하지 않았다는 뜻이에요. 서버를 켤 때 나면 대부분 아래 셋 중 하나예요.</p>
        <Try ko />
        <h2>1. 처음이라 내려받는 중</h2>
        <p>npx와 uvx는 처음 켤 때 패키지를 내려받아요. 터미널에서 서버 명령을 한 번 실행해 두면 다음부터 빨라요. 글이 멈추면 Ctrl+C로 끄세요.</p>
        <p>Claude Code는 30초를 기다려요. 더 기다리게 하려면 이렇게 켜세요.</p>
        <Block label="Mac, Linux">{"MCP_TIMEOUT=60000 claude"}</Block>
        <Block label="Windows PowerShell">{'$env:MCP_TIMEOUT = "60000"; claude'}</Block>
        <h2>2. 내려받다가 끊김</h2>
        <p>30초 안에 다 못 받으면 반만 받은 폴더가 남아요. 그 뒤로는 설정이 맞아도 계속 실패하고, 글이 Connection closed로 바뀌어요. 아래 폴더를 지우고 다시 켜면 새로 받아요.</p>
        <Block label="Windows">{"%LocalAppData%\\npm-cache\\_npx"}</Block>
        <Block label="Mac, Linux">{"~/.npm/_npx"}</Block>
        <h2>3. args 한 칸에 두 개를 넣음</h2>
        <p>이렇게 쓰면 Claude Code는 30초를 기다리다가 포기해요.</p>
        <Block>{'"args": ["-y @upstash/context7-mcp"]'}</Block>
        <p>하나씩 나눠야 해요.</p>
        <Block>{'"args": ["-y", "@upstash/context7-mcp"]'}</Block>
        <h2>쓰는 중에 나면</h2>
        <p>서버는 켜졌는데 일 하나가 오래 걸린 거예요. 일을 작게 나눠서 시키세요. Blender나 Obsidian처럼 다른 앱에 붙는 서버라면 그 앱이 켜져 있는지도 보세요.</p>
      </>
    ),
  },
  en: {
    title: "MCP error -32001: Request timed out. How to fix it",
    description: "The server did not answer in time. How to tell a slow first start from a mistake in the config.",
    body: (
      <>
        <p>The server did not answer in time. When it happens while the server starts, it is usually one of these three.</p>
        <Try />
        <h2>1. It is still downloading</h2>
        <p>npx and uvx download the package on the first start. Run the server&apos;s command once in a terminal, and the next start is fast. When it stops printing, end it with Ctrl+C.</p>
        <p>Claude Code waits 30 seconds. To let it wait longer, start it like this.</p>
        <Block label="Mac, Linux">{"MCP_TIMEOUT=60000 claude"}</Block>
        <Block label="Windows PowerShell">{'$env:MCP_TIMEOUT = "60000"; claude'}</Block>
        <h2>2. The download was cut off</h2>
        <p>When 30 seconds are not enough, half a package can stay behind. From then on the server fails even with a correct config, and the message turns into Connection closed. Delete this folder and start again: npx downloads it anew.</p>
        <Block label="Windows">{"%LocalAppData%\\npm-cache\\_npx"}</Block>
        <Block label="Mac, Linux">{"~/.npm/_npx"}</Block>
        <h2>3. Two things in one item of args</h2>
        <p>Written like this, Claude Code waits 30 seconds and gives up.</p>
        <Block>{'"args": ["-y @upstash/context7-mcp"]'}</Block>
        <p>Each one needs its own item.</p>
        <Block>{'"args": ["-y", "@upstash/context7-mcp"]'}</Block>
        <h2>While you are using it</h2>
        <p>The server runs, but one job took too long. Ask for smaller steps. If the server connects to another app, such as Blender or Obsidian, check that the app is open.</p>
      </>
    ),
  },
};

export const ERROR_GUIDES: ErrorGuide[] = [closed, enoent, missing, json, timeout];
