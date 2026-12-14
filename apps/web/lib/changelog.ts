import type { Locale } from "./i18n/config";

// What changed for people using DuoM, newest first. Written by hand from the commit history: only changes a user
// can see or use, in plain words. `id` is the entry's address (/changelog/<id>), so keep it once published.
// Each entry is a short document: a one-line summary for the list, then what changed, how to try it and why.
export type Area = "website" | "cli" | "safety" | "docs";
export const AREAS: Area[] = ["website", "cli", "safety", "docs"];

export type Step = { text: string; code?: string };
export type Doc = { title: string; summary: string; changes: string[]; steps: Step[]; why: string; links: [href: string, label: string][] };
export type Entry = { id: string; date: string; areas: Area[]; image?: string; doc: Record<Locale, Doc> };

export const CHANGELOG: Entry[] = [
  {
    id: "light-theme",
    date: "2026-12-14",
    areas: ["website"],
    image: "/shots/light-theme.webp",
    doc: {
      en: {
        title: "A lighter look and a new logo",
        summary: "DuoM now opens in a light theme with the new logo, and the home page starts with one search box.",
        changes: [
          "Light theme by default. The moon button at the top switches to dark, and DuoM remembers your choice.",
          "The new DuoM logo in the header and as the browser tab icon.",
          "The home page starts with a title, one large search box and the starter command, so the list is closer to the top.",
          "Icons across the site now come from one set (Google Material Symbols).",
          "A card shows one mark next to the maker: Official, a GitHub account or a verified domain, never two at once.",
        ],
        steps: [{ text: "Open the home page and search for the tool you need. To switch theme, press the moon or sun button at the top right." }],
        why: "Most visits are about finding one tool in a long list. A calm, light page with a single search box gets there faster, and one kind of mark per card makes \"Official\" mean only that.",
        links: [["/", "Open the home page"]],
      },
      ko: {
        title: "밝아진 화면과 새 로고",
        summary: "이제 DuoM이 밝은 화면과 새 로고로 열리고, 첫 화면은 큰 검색창 하나로 시작해요.",
        changes: [
          "기본 화면이 밝은 테마예요. 위쪽 달 버튼을 누르면 어두운 화면으로 바뀌고, 선택은 기억돼요.",
          "머리줄과 브라우저 탭 아이콘에 새 DuoM 로고를 넣었어요.",
          "첫 화면이 제목, 큰 검색창, 스타터 명령으로 시작해서 목록이 더 위에 보여요.",
          "사이트 전체 아이콘을 한 가지 세트(Google Material Symbols)로 맞췄어요.",
          "카드의 제작자 옆 표시는 하나만 나와요: 공식, GitHub 계정, 확인된 도메인 중 하나예요.",
        ],
        steps: [{ text: "첫 화면에서 필요한 도구를 검색해 보세요. 테마를 바꾸려면 오른쪽 위 달(또는 해) 버튼을 누르세요." }],
        why: "대부분은 긴 목록에서 도구 하나를 찾으러 와요. 차분하고 밝은 화면에 검색창 하나가 있으면 더 빨리 찾을 수 있고, 카드마다 표시를 하나로 줄이면 \"공식\"이 정말 공식이라는 뜻만 갖게 돼요.",
        links: [["/", "첫 화면 열기"]],
      },
      ja: {
        title: "明るい画面と新しいロゴ",
        summary: "DuoM は明るいテーマと新しいロゴで開き、ホームは大きな検索ボックスから始まります。",
        changes: [
          "既定は明るいテーマです。上の月のボタンでダークに切り替えられ、選択は保存されます。",
          "ヘッダーとブラウザのタブに新しい DuoM ロゴを入れました。",
          "ホームはタイトル、大きな検索ボックス、スターター コマンドから始まり、一覧が上に来ました。",
          "サイト全体のアイコンを一つのセット(Google Material Symbols)にそろえました。",
          "カードの作成元の横の印は一つだけです: 公式、GitHub アカウント、確認済みドメインのいずれかです。",
        ],
        steps: [{ text: "ホームで必要なツールを検索してください。テーマは右上の月(または太陽)のボタンで切り替えます。" }],
        why: "多くの人は長い一覧から一つのツールを探しに来ます。落ち着いた明るい画面に検索ボックスが一つあれば早く見つかり、印を一つに絞れば「公式」は公式だけを意味します。",
        links: [["/", "ホームを開く"]],
      },
      zh: {
        title: "更明亮的界面和新标志",
        summary: "DuoM 现在以浅色主题和新标志打开，首页从一个大搜索框开始。",
        changes: [
          "默认使用浅色主题。点击顶部的月亮按钮切换到深色，DuoM 会记住你的选择。",
          "页头和浏览器标签页使用新的 DuoM 标志。",
          "首页从标题、大搜索框和入门命令开始，列表更靠上。",
          "全站图标统一为一套（Google Material Symbols）。",
          "卡片上制作者旁边只显示一个标记：官方、GitHub 账号或已验证域名之一。",
        ],
        steps: [{ text: "在首页搜索你需要的工具。要切换主题，点击右上角的月亮（或太阳）按钮。" }],
        why: "大多数访问是为了在长列表中找到一个工具。安静明亮的页面加上一个搜索框能更快找到；每张卡片只保留一种标记，\"官方\"就只表示官方。",
        links: [["/", "打开首页"]],
      },
    },
  },
  {
    id: "windows-commands",
    date: "2026-12-14",
    areas: ["website", "cli"],
    doc: {
      en: {
        title: "Install commands that work in Windows PowerShell",
        summary: "On Windows, server pages now show a command PowerShell runs as written.",
        changes: [
          "On Windows, the -- in claude, codex and grok mcp add commands is shown in quotes ('--'), so PowerShell keeps it.",
          "For Claude Code on Windows, npx runs through cmd /c, as Claude Code's own docs ask.",
          "Mac and Linux see the same commands as before.",
          "Skill, rule and stack pages say up front that the DuoM CLI needs a free API key.",
        ],
        steps: [
          { text: "Copy the command from a server page on Windows. It looks like this:", code: "claude mcp add playwright '--' cmd /c npx -y @playwright/mcp" },
          { text: "For skills, rules and stacks, set your key first (once per window):", code: '$env:DUOM_API_KEY = "your_key"' },
        ],
        why: "Windows PowerShell removes a bare -- before passing it on, so Claude Code read the server's own flags as its own and stopped with \"unknown option '-y'\".",
        links: [["/docs#install-mcp", "Install an MCP server (docs)"], ["/account/keys", "Get a free API key"]],
      },
      ko: {
        title: "Windows PowerShell에서 그대로 되는 설치 명령",
        summary: "이제 Windows에서는 서버 페이지가 PowerShell에서 그대로 실행되는 명령을 보여줘요.",
        changes: [
          "Windows에서는 claude, codex, grok mcp add 명령의 -- 를 따옴표('--')로 감싸서 보여줘요. 그래야 PowerShell이 지우지 않아요.",
          "Windows의 Claude Code용 명령은 Claude Code 공식 문서대로 npx를 cmd /c로 실행해요.",
          "Mac과 Linux에서는 예전과 같은 명령이 나와요.",
          "스킬·규칙·스택 페이지에는 DuoM CLI에 무료 API 키가 필요하다는 안내가 미리 나와요.",
        ],
        steps: [
          { text: "Windows에서 서버 페이지의 명령을 복사하세요. 이런 모양이에요.", code: "claude mcp add playwright '--' cmd /c npx -y @playwright/mcp" },
          { text: "스킬·규칙·스택을 설치하기 전에 키를 먼저 넣으세요(창마다 한 번).", code: '$env:DUOM_API_KEY = "내_키"' },
        ],
        why: "Windows PowerShell은 따옴표 없는 -- 를 지우고 넘겨요. 그래서 Claude Code가 서버 명령의 옵션을 자기 옵션으로 읽고 \"unknown option '-y'\" 오류로 멈췄어요.",
        links: [["/docs#install-mcp", "MCP 서버 설치 (문서)"], ["/account/keys", "무료 API 키 받기"]],
      },
      ja: {
        title: "Windows PowerShell でそのまま動くインストールコマンド",
        summary: "Windows ではサーバーページが PowerShell でそのまま動くコマンドを表示します。",
        changes: [
          "Windows では claude、codex、grok の mcp add コマンドの -- を引用符('--')で囲んで表示します。PowerShell に消されないためです。",
          "Windows の Claude Code 向けには、公式ドキュメントのとおり npx を cmd /c で実行します。",
          "Mac と Linux では以前と同じコマンドです。",
          "スキル・ルール・スタックのページに、DuoM CLI には無料の API キーが必要なことを先に書きました。",
        ],
        steps: [
          { text: "Windows でサーバーページのコマンドをコピーします。次のような形です。", code: "claude mcp add playwright '--' cmd /c npx -y @playwright/mcp" },
          { text: "スキル・ルール・スタックの前にキーを設定します(ウィンドウごとに一回)。", code: '$env:DUOM_API_KEY = "あなたのキー"' },
        ],
        why: "Windows PowerShell は引用符のない -- を取り除いて渡すため、Claude Code がサーバー側のオプションを自分のものとして読み、\"unknown option '-y'\" で止まっていました。",
        links: [["/docs#install-mcp", "MCP サーバーのインストール(ドキュメント)"], ["/account/keys", "無料の API キーを取得"]],
      },
      zh: {
        title: "可直接在 Windows PowerShell 中运行的安装命令",
        summary: "在 Windows 上，服务器页面现在显示可在 PowerShell 中直接运行的命令。",
        changes: [
          "在 Windows 上，claude、codex 和 grok 的 mcp add 命令中的 -- 会加上引号（'--'），这样 PowerShell 不会把它去掉。",
          "Windows 上的 Claude Code 命令按其官方文档通过 cmd /c 运行 npx。",
          "Mac 和 Linux 上的命令保持不变。",
          "技能、规则和组合页面会提前说明 DuoM CLI 需要免费的 API 密钥。",
        ],
        steps: [
          { text: "在 Windows 上复制服务器页面的命令，形式如下：", code: "claude mcp add playwright '--' cmd /c npx -y @playwright/mcp" },
          { text: "安装技能、规则和组合前先设置密钥（每个窗口一次）：", code: '$env:DUOM_API_KEY = "你的密钥"' },
        ],
        why: "Windows PowerShell 会去掉不带引号的 --，于是 Claude Code 把服务器自己的参数当成了自己的，报错 \"unknown option '-y'\" 并停止。",
        links: [["/docs#install-mcp", "安装 MCP 服务器（文档）"], ["/account/keys", "获取免费 API 密钥"]],
      },
    },
  },
  {
    id: "skills-tab",
    date: "2026-12-13",
    areas: ["website"],
    image: "/shots/skills-tab.webp",
    doc: {
      en: {
        title: "A new skills tab and ZIP downloads",
        summary: "Skills are grouped by official maker and category, and every skill downloads as a ZIP.",
        changes: [
          "Official makers sit at the top with their logos and skill counts; pick one to see only theirs.",
          "Popular skills in two rows, then one row per category with a link to the full list.",
          "Skill and maker names are written the way their makers write them (Trail of Bits, Hugging Face, CodeQL).",
          "Skill pages are shorter: a one-line summary first, the agent's full description folded away, a path back at the top.",
          "Every skill downloads as a ZIP from its card or page, with its license and a note on where it came from.",
        ],
        steps: [
          { text: "Open the Skills tab and pick a maker or a category." },
          { text: "On a skill's page, press Download ZIP and unzip it into your tool's skills folder." },
        ],
        why: "With over a thousand skills, one long list hid the well-known makers and the categories people look for. A ZIP lets you look inside a skill before you install anything.",
        links: [["/?type=skill", "Open the Skills tab"], ["/docs#skills", "What a skill is (docs)"]],
      },
      ko: {
        title: "새 스킬 탭과 ZIP 다운로드",
        summary: "스킬을 공식 제작사와 카테고리로 나눠 보여주고, 모든 스킬을 ZIP으로 받을 수 있어요.",
        changes: [
          "공식 제작사가 로고와 스킬 개수와 함께 맨 위에 나와요. 누르면 그 제작사 스킬만 보여요.",
          "인기 스킬 두 줄 다음에, 카테고리마다 한 줄씩 보여주고 전체 목록 링크를 달았어요.",
          "스킬과 제작사 이름을 제작사가 쓰는 표기대로 보여줘요(Trail of Bits, Hugging Face, CodeQL).",
          "스킬 페이지가 짧아졌어요. 한 줄 요약이 먼저 나오고, 에이전트용 긴 설명은 접혀 있고, 위쪽에 돌아가는 경로가 있어요.",
          "카드나 페이지에서 모든 스킬을 ZIP으로 받을 수 있어요. 라이선스와 출처 안내 파일이 함께 들어 있어요.",
        ],
        steps: [
          { text: "스킬 탭을 열고 제작사나 카테고리를 고르세요." },
          { text: "스킬 페이지에서 ZIP 다운로드를 누르고, 쓰는 도구의 스킬 폴더에 풀면 돼요." },
        ],
        why: "스킬이 천 개가 넘으면서 긴 목록 하나로는 잘 알려진 제작사나 찾는 카테고리가 묻혔어요. ZIP으로 받으면 설치하기 전에 스킬 안을 직접 볼 수 있어요.",
        links: [["/?type=skill", "스킬 탭 열기"], ["/docs#skills", "스킬이란 (문서)"]],
      },
      ja: {
        title: "新しいスキルタブと ZIP ダウンロード",
        summary: "スキルを公式の作成元とカテゴリーで分けて表示し、すべてのスキルを ZIP でダウンロードできます。",
        changes: [
          "公式の作成元がロゴとスキル数とともに上部に並びます。選ぶとその作成元のスキルだけが表示されます。",
          "人気のスキルを二行、その後にカテゴリーごとに一行ずつ表示し、一覧へのリンクを付けました。",
          "スキル名と作成元名を作成元の表記どおりにしました(Trail of Bits、Hugging Face、CodeQL)。",
          "スキルページを短くしました。一行の要約が先に来て、エージェント向けの長い説明は折りたたまれ、上部に戻る道筋があります。",
          "カードやページからすべてのスキルを ZIP でダウンロードできます。ライセンスと出典の案内ファイルが入っています。",
        ],
        steps: [
          { text: "スキルタブを開いて、作成元かカテゴリーを選びます。" },
          { text: "スキルのページで ZIP ダウンロードを押し、使っているツールのスキルフォルダーに展開します。" },
        ],
        why: "スキルが千を超え、一つの長い一覧では有名な作成元や探しているカテゴリーが埋もれていました。ZIP ならインストール前に中身を確認できます。",
        links: [["/?type=skill", "スキルタブを開く"], ["/docs#skills", "スキルとは(ドキュメント)"]],
      },
      zh: {
        title: "新的技能标签页和 ZIP 下载",
        summary: "技能按官方制作者和分类展示，每个技能都能下载为 ZIP。",
        changes: [
          "官方制作者连同标志和技能数量显示在最上方，点击即可只看该制作者的技能。",
          "先显示两行热门技能，然后每个分类一行，并附上完整列表的链接。",
          "技能和制作者名称按制作者自己的写法显示（Trail of Bits、Hugging Face、CodeQL）。",
          "技能页面更简洁：先是一行摘要，给代理看的长说明折叠起来，顶部有返回路径。",
          "每个技能都能从卡片或页面下载为 ZIP，附带许可证和来源说明。",
        ],
        steps: [
          { text: "打开技能标签页，选择一个制作者或分类。" },
          { text: "在技能页面点击下载 ZIP，解压到你所用工具的技能文件夹。" },
        ],
        why: "技能超过一千个后，一个长列表会埋没知名制作者和大家要找的分类。下载 ZIP 可以在安装前先查看技能内容。",
        links: [["/?type=skill", "打开技能标签页"], ["/docs#skills", "什么是技能（文档）"]],
      },
    },
  },
  {
    id: "what-was-checked",
    date: "2026-12-13",
    areas: ["website", "safety"],
    image: "/shots/what-was-checked.webp",
    doc: {
      en: {
        title: "Server pages say what was checked",
        summary: "Each MCP server page lists what the risk check covered and what to have ready before you install.",
        changes: [
          "A section on every server page lists what DuoM checked: the package code, the keys it asks for, its license and how it is kept up.",
          "The popularity score explains where its number comes from.",
          "Before the add button: the program the server needs (Node.js, uv or Docker) and the keys to have ready.",
        ],
        steps: [{ text: "Open any MCP server page and read the risk signals and what was checked before installing." }],
        why: "\"No signals\" is not the same as \"safe\". Showing what was and was not checked lets you judge that difference yourself.",
        links: [["/servers/io.github.github/github-mcp-server", "See an example: GitHub MCP"], ["/docs#risk", "Risk signals (docs)"]],
      },
      ko: {
        title: "서버 페이지에 무엇을 검사했는지 표시",
        summary: "MCP 서버 페이지마다 위험 검사가 어디까지 봤는지와 설치 전에 준비할 것을 보여줘요.",
        changes: [
          "서버 페이지마다 DuoM이 무엇을 검사했는지 나와요: 패키지 코드, 요구하는 키, 라이선스, 관리 상태.",
          "인기 점수가 어떤 숫자로 매겨졌는지 설명이 붙었어요.",
          "추가 버튼 위에 서버에 필요한 프로그램(Node.js, uv, Docker)과 준비할 키가 나와요.",
        ],
        steps: [{ text: "MCP 서버 페이지를 열고, 설치하기 전에 위험 신호와 검사한 내용을 읽어 보세요." }],
        why: "\"신호 없음\"이 \"안전함\"과 같은 뜻은 아니에요. 무엇을 검사했고 무엇은 못 했는지 보여줘야 그 차이를 직접 판단할 수 있어요.",
        links: [["/servers/io.github.github/github-mcp-server", "예시 보기: GitHub MCP"], ["/docs#risk", "위험 신호 (문서)"]],
      },
      ja: {
        title: "サーバーページに何を確認したかを表示",
        summary: "各 MCP サーバーページに、リスク確認の範囲とインストール前に用意するものを表示します。",
        changes: [
          "各サーバーページに DuoM が確認した内容が並びます: パッケージのコード、求めるキー、ライセンス、保守状況。",
          "人気スコアがどの数字から出ているかの説明を付けました。",
          "追加ボタンの上に、サーバーに必要なプログラム(Node.js、uv、Docker)と用意するキーを表示します。",
        ],
        steps: [{ text: "MCP サーバーのページを開き、インストールする前にリスクシグナルと確認した内容を読んでください。" }],
        why: "「シグナルなし」は「安全」と同じではありません。何を確認し何を確認できなかったかを見せれば、その違いを自分で判断できます。",
        links: [["/servers/io.github.github/github-mcp-server", "例を見る: GitHub MCP"], ["/docs#risk", "リスクシグナル(ドキュメント)"]],
      },
      zh: {
        title: "服务器页面会说明检查了什么",
        summary: "每个 MCP 服务器页面都会列出风险检查覆盖的范围，以及安装前需要准备什么。",
        changes: [
          "每个服务器页面都会列出 DuoM 检查了什么：包代码、需要的密钥、许可证和维护情况。",
          "热度分数会说明它来自哪些数字。",
          "在添加按钮上方显示服务器所需的程序（Node.js、uv 或 Docker）和要准备的密钥。",
        ],
        steps: [{ text: "打开任意 MCP 服务器页面，安装前先看风险信号和检查内容。" }],
        why: "\"没有信号\"不等于\"安全\"。展示检查了什么、没检查什么，你才能自己判断其中的差别。",
        links: [["/servers/io.github.github/github-mcp-server", "看一个例子：GitHub MCP"], ["/docs#risk", "风险信号（文档）"]],
      },
    },
  },
  {
    id: "cli-audit",
    date: "2026-12-12",
    areas: ["cli", "safety"],
    doc: {
      en: {
        title: "CLI 1.4: audit what you already have",
        summary: "duom audit checks the MCP servers already set up in your tools, and changes nothing.",
        changes: [
          "Reads the MCP servers set up in Claude Code, Claude Desktop, Cursor, VS Code, Windsurf, Gemini CLI, LM Studio, Codex and Grok Build, plus this folder's project files.",
          "For each one: DuoM's risk signals, known vulnerabilities in the exact version you run, keys written in plain text and versions that are not pinned.",
          "Only package names, versions and server addresses are sent to DuoM; an address that looks like it holds a personal token is not sent.",
          "undo now shows what the last add put in and where, and asks before removing it.",
        ],
        steps: [
          { text: "Run it in any folder:", code: "npx @duom/cli@1.4 audit" },
          { text: "To take out what the last add installed:", code: "npx @duom/cli@1.4 undo" },
        ],
        why: "Most people already have MCP servers set up from before they knew what to look for. Checking those matters as much as checking new ones.",
        links: [["/docs#cli", "DuoM CLI reference (docs)"]],
      },
      ko: {
        title: "CLI 1.4: 이미 설치한 것 점검하기",
        summary: "duom audit가 내 도구에 이미 설정된 MCP 서버를 점검해요. 아무것도 바꾸지 않아요.",
        changes: [
          "Claude Code, Claude Desktop, Cursor, VS Code, Windsurf, Gemini CLI, LM Studio, Codex, Grok Build와 지금 폴더의 프로젝트 파일에 설정된 MCP 서버를 읽어요.",
          "서버마다 DuoM 위험 신호, 지금 쓰는 정확한 버전의 알려진 취약점, 평문으로 적힌 키, 고정되지 않은 버전을 보여줘요.",
          "DuoM에는 패키지 이름, 버전, 서버 주소만 보내요. 개인 토큰이 들어 있어 보이는 주소는 보내지 않아요.",
          "undo는 마지막 add가 무엇을 어디에 넣었는지 먼저 보여주고, 지우기 전에 물어봐요.",
        ],
        steps: [
          { text: "아무 폴더에서나 실행하세요.", code: "npx @duom/cli@1.4 audit" },
          { text: "마지막 add로 설치한 것을 빼려면:", code: "npx @duom/cli@1.4 undo" },
        ],
        why: "대부분은 무엇을 봐야 하는지 알기 전에 이미 MCP 서버를 설정해 뒀어요. 새로 설치하는 것만큼 이미 있는 것을 점검하는 게 중요해요.",
        links: [["/docs#cli", "DuoM CLI 설명 (문서)"]],
      },
      ja: {
        title: "CLI 1.4: すでに入れたものを点検",
        summary: "duom audit は各ツールに設定済みの MCP サーバーを点検します。何も変更しません。",
        changes: [
          "Claude Code、Claude Desktop、Cursor、VS Code、Windsurf、Gemini CLI、LM Studio、Codex、Grok Build と、このフォルダーのプロジェクトファイルに設定された MCP サーバーを読みます。",
          "サーバーごとに DuoM のリスクシグナル、使っている正確なバージョンの既知の脆弱性、平文で書かれたキー、固定されていないバージョンを表示します。",
          "DuoM に送るのはパッケージ名、バージョン、サーバーのアドレスだけです。個人のトークンを含むように見えるアドレスは送りません。",
          "undo は直前の add が何をどこに入れたかを先に見せ、削除する前に確認します。",
        ],
        steps: [
          { text: "どのフォルダーでも実行できます。", code: "npx @duom/cli@1.4 audit" },
          { text: "直前の add で入れたものを外すには:", code: "npx @duom/cli@1.4 undo" },
        ],
        why: "多くの人は、何を見るべきか知る前から MCP サーバーを設定しています。新しく入れるものと同じくらい、すでにあるものの点検が大切です。",
        links: [["/docs#cli", "DuoM CLI リファレンス(ドキュメント)"]],
      },
      zh: {
        title: "CLI 1.4：检查你已经装了什么",
        summary: "duom audit 会检查你的工具中已配置的 MCP 服务器，不做任何修改。",
        changes: [
          "读取 Claude Code、Claude Desktop、Cursor、VS Code、Windsurf、Gemini CLI、LM Studio、Codex、Grok Build 以及当前文件夹项目文件中配置的 MCP 服务器。",
          "逐个显示 DuoM 风险信号、你所用确切版本的已知漏洞、明文写入的密钥和未固定的版本。",
          "只向 DuoM 发送包名、版本和服务器地址；看起来含有个人令牌的地址不会发送。",
          "undo 会先显示上一次 add 装了什么、装在哪里，删除前会询问。",
        ],
        steps: [
          { text: "在任意文件夹运行：", code: "npx @duom/cli@1.4 audit" },
          { text: "要移除上一次 add 安装的内容：", code: "npx @duom/cli@1.4 undo" },
        ],
        why: "很多人在知道该看什么之前就已经配置了 MCP 服务器。检查已有的和检查新装的一样重要。",
        links: [["/docs#cli", "DuoM CLI 参考（文档）"]],
      },
    },
  },
  {
    id: "pypi-mcpb-code",
    date: "2026-12-12",
    areas: ["safety"],
    doc: {
      en: {
        title: "Risk signals read PyPI and mcpb code too",
        summary: "Besides npm, DuoM now reads the code of PyPI packages and mcpb bundles for risk signals.",
        changes: [
          "PyPI packages: the wheel is read, or the source package when there is no wheel, with the same signals as npm.",
          "mcpb bundles are read the same way.",
          "When no code could be read, the page says \"code not visible\" instead of looking clean.",
          "Known vulnerabilities of every checked version are looked up again twice a week.",
          "The full registry is synced twice a week, so a version pulled from it (for example a malicious release) disappears here too.",
        ],
        steps: [{ text: "Open a server that runs with uvx or as an mcpb bundle; its risk signals now cover its code." }],
        why: "Many MCP servers are Python packages. Reading only npm left those without code checks.",
        links: [["/docs#risk", "Risk signals (docs)"], ["/?run=uvx", "Servers that run with uvx"]],
      },
      ko: {
        title: "PyPI와 mcpb 코드도 위험 신호 검사",
        summary: "npm에 더해 PyPI 패키지와 mcpb 번들의 코드도 읽어서 위험 신호를 찾아요.",
        changes: [
          "PyPI 패키지는 wheel을 읽고, wheel이 없으면 소스 패키지를 읽어요. npm과 같은 신호를 찾아요.",
          "mcpb 번들도 같은 방식으로 읽어요.",
          "코드를 읽지 못했으면 깨끗해 보이게 두지 않고 \"코드를 볼 수 없음\"이라고 표시해요.",
          "검사한 모든 버전의 알려진 취약점을 일주일에 두 번 다시 확인해요.",
          "레지스트리 전체를 일주일에 두 번 맞춰서, 거기서 내려간 버전(예: 악성 릴리스)은 DuoM에서도 사라져요.",
        ],
        steps: [{ text: "uvx나 mcpb 번들로 실행되는 서버를 열어 보세요. 위험 신호가 이제 코드까지 다뤄요." }],
        why: "MCP 서버 중 상당수가 Python 패키지예요. npm만 읽으면 이 서버들은 코드 검사를 받지 못했어요.",
        links: [["/docs#risk", "위험 신호 (문서)"], ["/?run=uvx", "uvx로 실행되는 서버 보기"]],
      },
      ja: {
        title: "PyPI と mcpb のコードもリスク確認",
        summary: "npm に加えて、PyPI パッケージと mcpb バンドルのコードも読んでリスクシグナルを探します。",
        changes: [
          "PyPI パッケージは wheel を、wheel がなければソースパッケージを読み、npm と同じシグナルを探します。",
          "mcpb バンドルも同じ方法で読みます。",
          "コードを読めなかったときは、問題がないように見せず「コードを確認できません」と表示します。",
          "確認したすべてのバージョンの既知の脆弱性を週 2 回調べ直します。",
          "レジストリ全体を週 2 回同期し、そこから取り下げられたバージョン(悪意のあるリリースなど)は DuoM からも消えます。",
        ],
        steps: [{ text: "uvx や mcpb バンドルで動くサーバーを開いてください。リスクシグナルがコードまで対象にしています。" }],
        why: "MCP サーバーの多くは Python パッケージです。npm だけを読んでいては、それらのコードが確認されませんでした。",
        links: [["/docs#risk", "リスクシグナル(ドキュメント)"], ["/?run=uvx", "uvx で動くサーバー"]],
      },
      zh: {
        title: "风险信号也会读取 PyPI 和 mcpb 代码",
        summary: "除了 npm，DuoM 现在也会读取 PyPI 包和 mcpb 捆绑包的代码来查找风险信号。",
        changes: [
          "PyPI 包读取 wheel，没有 wheel 时读取源码包，查找与 npm 相同的信号。",
          "mcpb 捆绑包也以同样的方式读取。",
          "读不到代码时会显示\"无法查看代码\"，而不是看起来很干净。",
          "每个已检查版本的已知漏洞每周重新查询两次。",
          "每周两次同步整个注册表，从中撤下的版本（例如恶意发布）在这里也会消失。",
        ],
        steps: [{ text: "打开一个用 uvx 或 mcpb 捆绑包运行的服务器，它的风险信号现在覆盖了代码。" }],
        why: "很多 MCP 服务器是 Python 包。只读取 npm 的话，这些服务器就没有代码检查。",
        links: [["/docs#risk", "风险信号（文档）"], ["/?run=uvx", "用 uvx 运行的服务器"]],
      },
    },
  },
  {
    id: "korean-guides",
    date: "2026-12-12",
    areas: ["docs"],
    doc: {
      en: {
        title: "Korean guides for Claude Code MCP",
        summary: "Step-by-step guides in Korean for adding and managing MCP servers in Claude Code.",
        changes: [
          "Adding a server with claude mcp add, for servers that run on your machine and remote ones.",
          "Choosing the scope (local, project, user) and giving a server its keys.",
          "Checking that a server works, and removing it.",
          "The guides are written in Korean only for now.",
        ],
        steps: [{ text: "Open the guides from the footer of the Korean site." }],
        why: "Korean readers asked for the basics in their own language, starting from the official Claude Code docs.",
        links: [["/ko/guides", "Open the guides (Korean)"]],
      },
      ko: {
        title: "Claude Code MCP 한국어 가이드",
        summary: "Claude Code에서 MCP 서버를 추가하고 관리하는 방법을 한국어로 단계별 정리했어요.",
        changes: [
          "claude mcp add로 서버 추가하기: 내 컴퓨터에서 실행하는 서버와 원격 서버 모두요.",
          "범위(local, project, user) 고르기와 서버에 키 넣기.",
          "서버가 잘 작동하는지 확인하고 지우기.",
        ],
        steps: [{ text: "한국어 사이트 아래쪽 링크 줄의 MCP 안내에서 열 수 있어요." }],
        why: "기본부터 한국어로 보고 싶다는 요청이 있어서, Claude Code 공식 문서를 기준으로 정리했어요.",
        links: [["/ko/guides", "가이드 열기"]],
      },
      ja: {
        title: "Claude Code MCP の韓国語ガイド",
        summary: "Claude Code で MCP サーバーを追加・管理する方法を韓国語で順に説明しました。",
        changes: [
          "claude mcp add でのサーバー追加: 手元で動くサーバーとリモートサーバーの両方です。",
          "スコープ(local、project、user)の選び方と、サーバーへのキーの渡し方。",
          "サーバーが動くかの確認と削除。",
          "ガイドは今のところ韓国語のみです。",
        ],
        steps: [{ text: "韓国語サイトのフッターから開けます。" }],
        why: "基本を母語で読みたいという声に応え、Claude Code の公式ドキュメントをもとにまとめました。",
        links: [["/ko/guides", "ガイドを開く(韓国語)"]],
      },
      zh: {
        title: "Claude Code MCP 韩语指南",
        summary: "用韩语分步说明如何在 Claude Code 中添加和管理 MCP 服务器。",
        changes: [
          "用 claude mcp add 添加服务器：包括在本机运行的服务器和远程服务器。",
          "选择作用范围（local、project、user）并为服务器提供密钥。",
          "检查服务器是否正常工作，以及如何删除。",
          "这些指南目前只有韩语版本。",
        ],
        steps: [{ text: "可在韩语站点的页脚打开。" }],
        why: "韩语读者希望用母语了解基础知识，因此以 Claude Code 官方文档为基础整理。",
        links: [["/ko/guides", "打开指南（韩语）"]],
      },
    },
  },
  {
    id: "bundles",
    date: "2026-12-11",
    areas: ["website", "cli"],
    doc: {
      en: {
        title: "Bundles: pick several, install with one command",
        summary: "Collect up to five items as you browse, then install them all with one CLI command.",
        changes: [
          "Press + on a card or an item's page to put it in the tray at the bottom of the screen.",
          "A bundle holds up to five items, from any type: MCP servers, skills, rules and stacks.",
          "One command installs them all, and one undo takes them all out.",
          "The list can be shared by link.",
        ],
        steps: [
          { text: "Press + on the items you want, then open the tray at the bottom." },
          { text: "Copy the command it shows. It names every item:", code: "npx @duom/cli@1.4 add <item> <item> --client claude-code" },
        ],
        why: "Setting up a new project usually means several tools at once. Installing them one by one meant repeating the same steps.",
        links: [["/docs#install-stack", "Install several at once (docs)"]],
      },
      ko: {
        title: "묶음: 여러 개 골라 명령 한 줄로 설치",
        summary: "둘러보면서 최대 5개까지 모은 뒤, CLI 명령 한 줄로 한꺼번에 설치해요.",
        changes: [
          "카드나 항목 페이지의 +를 누르면 화면 아래쪽 트레이에 담겨요.",
          "MCP 서버, 스킬, 규칙, 스택을 섞어서 최대 5개까지 담을 수 있어요.",
          "명령 한 줄로 모두 설치하고, undo 한 번으로 모두 빼요.",
          "목록은 링크로 공유할 수 있어요.",
        ],
        steps: [
          { text: "원하는 항목의 +를 누르고, 아래쪽 트레이를 여세요." },
          { text: "트레이에 나온 명령을 복사하세요. 담은 항목이 모두 들어 있어요.", code: "npx @duom/cli@1.4 add <항목> <항목> --client claude-code" },
        ],
        why: "새 프로젝트를 준비할 때는 보통 도구 여러 개를 한 번에 설치해요. 하나씩 설치하면 같은 과정을 계속 반복해야 했어요.",
        links: [["/docs#install-stack", "여러 개 한 번에 설치 (문서)"]],
      },
      ja: {
        title: "バンドル: 複数選んでコマンド一行でインストール",
        summary: "見ながら最大 5 つまで集め、CLI コマンド一行でまとめてインストールします。",
        changes: [
          "カードや項目ページの + を押すと、画面下のトレイに入ります。",
          "MCP サーバー、スキル、ルール、スタックを混ぜて最大 5 つまで入れられます。",
          "コマンド一行ですべてインストールし、undo 一回ですべて外します。",
          "リストはリンクで共有できます。",
        ],
        steps: [
          { text: "欲しい項目の + を押し、下のトレイを開きます。" },
          { text: "トレイに出るコマンドをコピーします。入れた項目がすべて含まれます。", code: "npx @duom/cli@1.4 add <項目> <項目> --client claude-code" },
        ],
        why: "新しいプロジェクトの準備では、たいてい複数のツールを一度に入れます。一つずつだと同じ手順の繰り返しでした。",
        links: [["/docs#install-stack", "まとめてインストール(ドキュメント)"]],
      },
      zh: {
        title: "组合包：选多个，一条命令安装",
        summary: "浏览时收集最多五个项目，然后用一条 CLI 命令全部安装。",
        changes: [
          "在卡片或项目页面上点 +，它会进入屏幕底部的托盘。",
          "一个组合包最多五个项目，可混合 MCP 服务器、技能、规则和组合。",
          "一条命令全部安装，一次 undo 全部移除。",
          "列表可以通过链接分享。",
        ],
        steps: [
          { text: "在想要的项目上点 +，然后打开底部托盘。" },
          { text: "复制托盘显示的命令，其中包含所有项目：", code: "npx @duom/cli@1.4 add <项目> <项目> --client claude-code" },
        ],
        why: "准备新项目时通常要一次装好几个工具，逐个安装意味着重复同样的步骤。",
        links: [["/docs#install-stack", "一次安装多个（文档）"]],
      },
    },
  },
  {
    id: "starter-stack",
    date: "2026-12-09",
    areas: ["website"],
    doc: {
      en: {
        title: "A starter stack for people new to MCP",
        summary: "Five MCP servers that work with no account or key, installed with one command.",
        changes: [
          "A stack of five MCP servers that need no sign-up and no API key.",
          "Its install command sits on the home page, under the search box.",
          "The stack's page lists each server and what it does.",
        ],
        steps: [{ text: "Run it in your project folder:", code: "npx @duom/cli@1.4 add stack/starter" }],
        why: "The first MCP server is the hardest one. Starting with servers that need nothing else lets you see what MCP does in a minute.",
        links: [["/stack/starter", "See what is in the starter stack"]],
      },
      ko: {
        title: "MCP가 처음인 사람을 위한 스타터 스택",
        summary: "계정이나 키 없이 바로 작동하는 MCP 서버 5개를 명령 한 줄로 설치해요.",
        changes: [
          "가입도 API 키도 필요 없는 MCP 서버 5개를 한 스택으로 묶었어요.",
          "설치 명령은 첫 화면 검색창 아래에 있어요.",
          "스택 페이지에서 서버마다 무엇을 하는지 볼 수 있어요.",
        ],
        steps: [{ text: "프로젝트 폴더에서 실행하세요.", code: "npx @duom/cli@1.4 add stack/starter" }],
        why: "첫 MCP 서버가 가장 어려워요. 다른 준비가 필요 없는 서버로 시작하면 MCP가 무엇을 하는지 1분 안에 볼 수 있어요.",
        links: [["/stack/starter", "스타터 스택 구성 보기"]],
      },
      ja: {
        title: "MCP が初めての人のためのスターター スタック",
        summary: "アカウントもキーもいらない MCP サーバー 5 つを、コマンド一行でインストールします。",
        changes: [
          "登録も API キーも不要な MCP サーバー 5 つを一つのスタックにまとめました。",
          "インストールコマンドはホームの検索ボックスの下にあります。",
          "スタックのページで各サーバーが何をするかを確認できます。",
        ],
        steps: [{ text: "プロジェクトのフォルダーで実行します。", code: "npx @duom/cli@1.4 add stack/starter" }],
        why: "最初の MCP サーバーが一番難しいものです。ほかに準備のいらないサーバーから始めれば、MCP が何をするか 1 分で分かります。",
        links: [["/stack/starter", "スターター スタックの中身を見る"]],
      },
      zh: {
        title: "面向 MCP 新手的入门组合",
        summary: "五个无需账号或密钥即可使用的 MCP 服务器，一条命令安装。",
        changes: [
          "把五个无需注册、无需 API 密钥的 MCP 服务器组成一个组合。",
          "安装命令就在首页搜索框下方。",
          "组合页面列出了每个服务器的用途。",
        ],
        steps: [{ text: "在项目文件夹中运行：", code: "npx @duom/cli@1.4 add stack/starter" }],
        why: "第一个 MCP 服务器最难。先从什么都不用准备的服务器开始，一分钟就能看到 MCP 能做什么。",
        links: [["/stack/starter", "查看入门组合包含什么"]],
      },
    },
  },
];
