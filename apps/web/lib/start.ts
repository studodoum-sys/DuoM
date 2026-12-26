// /start: what to install first, by what a person wants to do. For people new to AI tools, so few picks and no jargon.
// Each `needs` was read in the maker's own docs (2026-12-26). Risk signals are not written here: the page reads them from the
// catalog, and a pick that gets a high one leaves the page by itself.
// shortcut: a hand-kept list; look at it again when a maker changes what their server needs.
import type { Locale } from "./i18n/config";

type Text = Record<Locale, string>;
export type Pick = { name: string; why: Text; needs?: Text };
export type Goal = { id: string; title: Text; picks: Pick[] };

const NOTHING: Text = { en: "Nothing", ko: "없음", ja: "なし", zh: "无" };
export const account = (service: string): Text => ({ en: `${/^[AEIOU]/.test(service) ? "An" : "A"} ${service} account`, ko: `${service} 계정`, ja: `${service} アカウント`, zh: `${service} 账号` });

export const GOALS: Goal[] = [
  {
    id: "code",
    title: { en: "Write code", ko: "코딩하기", ja: "コードを書く", zh: "写代码" },
    picks: [
      {
        name: "io.github.upstash/context7",
        why: {
          en: "Hands your AI the current docs of a library, so it stops writing code that no longer works.",
          ko: "라이브러리의 최신 설명서를 AI에게 보여 줘서, 이제는 안 되는 옛 코드를 덜 쓰게 해요.",
          ja: "ライブラリの最新ドキュメントを AI に渡し、もう動かない古いコードを書きにくくします。",
          zh: "把库的最新文档交给 AI，减少写出已经失效的旧代码。",
        },
        needs: NOTHING,
      },
      {
        name: "io.github.github/github-mcp-server",
        why: {
          en: "Finds and sorts your issues, pull requests and code on GitHub.",
          ko: "GitHub의 이슈, PR, 코드를 찾고 정리해요.",
          ja: "GitHub の Issue、プルリクエスト、コードを探して整理します。",
          zh: "查找并整理 GitHub 上的 issue、PR 和代码。",
        },
        needs: { en: "A GitHub account and an access token", ko: "GitHub 계정과 토큰", ja: "GitHub アカウントとトークン", zh: "GitHub 账号和令牌" },
      },
    ],
  },
  {
    id: "browser",
    title: { en: "Use websites", ko: "웹사이트 다루기", ja: "ウェブサイトを操作する", zh: "操作网页" },
    picks: [
      {
        name: "io.github.microsoft/playwright-mcp",
        why: {
          en: "Your AI opens a browser, clicks and types. Good for trying out a site you are building.",
          ko: "AI가 브라우저를 열고 누르고 입력해요. 만들고 있는 웹사이트를 확인할 때 좋아요.",
          ja: "AI がブラウザを開き、クリックや入力をします。作っているサイトの確認に便利です。",
          zh: "AI 会打开浏览器，点击并输入。适合检查正在制作的网站。",
        },
        needs: { en: "Node.js (free)", ko: "Node.js (무료)", ja: "Node.js（無料）", zh: "Node.js（免费）" },
      },
    ],
  },
  {
    id: "notes",
    title: { en: "Notes and documents", ko: "메모와 문서", ja: "メモと文書", zh: "笔记和文档" },
    picks: [
      {
        name: "com.notion/mcp",
        why: {
          en: "Searches your Notion pages, reads them and writes new ones.",
          ko: "노션 페이지를 찾아 읽고, 새로 써요.",
          ja: "Notion のページを探して読み、新しく書きます。",
          zh: "搜索并阅读你的 Notion 页面，也能新建页面。",
        },
        needs: account("Notion"),
      },
      {
        name: "io.github.MarkusPfundstein/mcp-obsidian",
        why: {
          en: "Finds and edits the notes in the Obsidian app on your computer.",
          ko: "내 컴퓨터의 Obsidian 노트를 찾고 고쳐요.",
          ja: "パソコンの Obsidian にあるノートを探して編集します。",
          zh: "查找并编辑电脑上 Obsidian 里的笔记。",
        },
        needs: {
          en: "Obsidian, its free Local REST API plugin, and uv (free)",
          ko: "Obsidian, 무료 플러그인 Local REST API, uv (무료)",
          ja: "Obsidian、無料プラグイン Local REST API、uv（無料）",
          zh: "Obsidian、免费插件 Local REST API、uv（免费）",
        },
      },
    ],
  },
  {
    id: "design",
    title: { en: "Drawings and design", ko: "그림과 디자인", ja: "図とデザイン", zh: "绘图和设计" },
    picks: [
      {
        name: "io.github.excalidraw/excalidraw-mcp",
        why: {
          en: "Describe a diagram and it draws one in a hand-drawn style.",
          ko: "말로 설명하면 손으로 그린 듯한 도표를 그려 줘요.",
          ja: "言葉で説明すると、手描き風の図を描きます。",
          zh: "用文字描述，它就会画出手绘风格的图。",
        },
        needs: {
          en: "An app that can show drawings, such as Claude or VS Code",
          ko: "그림을 보여 줄 수 있는 앱 (Claude, VS Code 등)",
          ja: "図を表示できるアプリ（Claude、VS Code など）",
          zh: "能显示图形的应用（如 Claude、VS Code）",
        },
      },
      {
        name: "com.figma.mcp/mcp",
        why: {
          en: "Reads a Figma design and turns it into code.",
          ko: "Figma 디자인을 읽고 코드로 옮겨요.",
          ja: "Figma のデザインを読み取り、コードにします。",
          zh: "读取 Figma 设计并转换成代码。",
        },
        needs: {
          en: "A Figma account. The free plan allows 20 reads a month",
          ko: "Figma 계정. 무료 요금제는 한 달에 20번까지 읽어요",
          ja: "Figma アカウント。無料プランで読み取れるのは月 20 回までです",
          zh: "Figma 账号。免费版每月最多读取 20 次",
        },
      },
    ],
  },
  {
    id: "3d",
    title: { en: "3D", ko: "3D 만들기", ja: "3D を作る", zh: "制作 3D" },
    picks: [
      {
        name: "org.blender/mcp",
        why: {
          en: "Made by Blender. Looks at your scene, reads the manual and runs code in Blender.",
          ko: "Blender가 직접 만들었어요. 장면을 살펴보고, 설명서를 찾고, Blender 안에서 코드를 실행해요.",
          ja: "Blender 公式。シーンを確認し、マニュアルを調べ、Blender の中でコードを実行します。",
          zh: "Blender 官方制作。查看场景、查阅手册，并在 Blender 中运行代码。",
        },
        needs: { en: "Claude Desktop, Blender 5.1 or newer and its MCP add-on", ko: "Claude Desktop, Blender 5.1 이상과 MCP 애드온", ja: "Claude Desktop、Blender 5.1 以降と MCP アドオン", zh: "Claude Desktop、Blender 5.1 或更高版本及其 MCP 插件" },
      },
      {
        name: "io.github.ahujasid/mcp-for-blender",
        why: {
          en: "The one most people use, in Claude Code, Cursor and others. Not made by Blender.",
          ko: "가장 많이 쓰이고, Claude Code와 Cursor에서도 돼요. Blender가 만든 건 아니에요.",
          ja: "最も使われていて、Claude Code や Cursor でも動きます。Blender が作ったものではありません。",
          zh: "使用人数最多，也支持 Claude Code 和 Cursor。并非由 Blender 制作。",
        },
        needs: { en: "Blender, its add-on, and uv (free)", ko: "Blender, 전용 애드온, uv (무료)", ja: "Blender、専用アドオン、uv（無料）", zh: "Blender、专用插件、uv（免费）" },
      },
    ],
  },
  {
    id: "games",
    title: { en: "Make games", ko: "게임 만들기", ja: "ゲームを作る", zh: "制作游戏" },
    picks: [
      {
        name: "io.github.CoplayDev/unity-mcp",
        why: {
          en: "Arranges scenes, edits scripts and runs tests in Unity.",
          ko: "Unity에서 장면을 꾸미고, 스크립트를 고치고, 테스트를 돌려요.",
          ja: "Unity でシーンを整え、スクリプトを直し、テストを実行します。",
          zh: "在 Unity 中布置场景、修改脚本并运行测试。",
        },
        needs: { en: "Unity 2021.3 or newer, its free package, and uv (free)", ko: "Unity 2021.3 이상, 무료 패키지, uv (무료)", ja: "Unity 2021.3 以降、無料パッケージ、uv（無料）", zh: "Unity 2021.3 或更高版本、免费扩展包、uv（免费）" },
      },
      {
        name: "io.github.Coding-Solo/godot-mcp",
        why: {
          en: "Runs your Godot project, reads its errors and edits scenes.",
          ko: "Godot 프로젝트를 실행해 오류를 읽고, 장면을 고쳐요.",
          ja: "Godot のプロジェクトを実行してエラーを読み、シーンを編集します。",
          zh: "运行 Godot 项目，读取错误并编辑场景。",
        },
        needs: { en: "Godot and Node.js (both free)", ko: "Godot, Node.js (모두 무료)", ja: "Godot、Node.js（どちらも無料）", zh: "Godot、Node.js（均免费）" },
      },
    ],
  },
  {
    id: "media",
    title: { en: "Music and video", ko: "음악과 영상", ja: "音楽と動画", zh: "音乐和视频" },
    picks: [
      {
        name: "io.github.ahujasid/ableton-mcp",
        why: {
          en: "Adds tracks, instruments and clips in Ableton Live as you describe them.",
          ko: "Ableton Live에서 트랙, 악기, 클립을 말로 만들어요.",
          ja: "Ableton Live のトラック、楽器、クリップを言葉で作ります。",
          zh: "用文字在 Ableton Live 中创建音轨、乐器和片段。",
        },
        needs: { en: "Ableton Live, its script, and uv (free)", ko: "Ableton Live, 전용 스크립트, uv (무료)", ja: "Ableton Live、専用スクリプト、uv（無料）", zh: "Ableton Live、专用脚本、uv（免费）" },
      },
      {
        name: "io.github.samuelgursky/davinci-resolve-mcp",
        why: {
          en: "Cuts, sorts clips and corrects color in DaVinci Resolve.",
          ko: "DaVinci Resolve에서 컷을 자르고, 클립을 정리하고, 색을 보정해요.",
          ja: "DaVinci Resolve でカット、クリップ整理、色補正をします。",
          zh: "在 DaVinci Resolve 中剪辑、整理素材并调色。",
        },
        needs: { en: "DaVinci Resolve Studio (paid) and Node.js (free)", ko: "DaVinci Resolve Studio (유료), Node.js (무료)", ja: "DaVinci Resolve Studio（有料）、Node.js（無料）", zh: "DaVinci Resolve Studio（付费）、Node.js（免费）" },
      },
    ],
  },
  {
    id: "automation",
    title: { en: "Automate and manage work", ko: "자동화와 업무 관리", ja: "自動化と仕事の管理", zh: "自动化和工作管理" },
    picks: [
      {
        name: "io.github.czlonkowski/n8n-mcp",
        why: {
          en: "Builds an n8n workflow from your description and finds what is wrong with it.",
          ko: "말로 설명하면 n8n 자동화를 만들고, 잘못된 곳을 찾아 줘요.",
          ja: "説明から n8n のワークフローを作り、間違いを見つけます。",
          zh: "根据描述创建 n8n 工作流，并找出其中的问题。",
        },
        needs: { en: "Node.js (free). An n8n API key to save into your own n8n", ko: "Node.js (무료). 내 n8n에 저장하려면 n8n의 API 키", ja: "Node.js（無料）。自分の n8n に保存するには n8n の API キー", zh: "Node.js（免费）。要保存到自己的 n8n，需要 n8n 的 API 密钥" },
      },
      {
        name: "com.atlassian/atlassian-mcp-server",
        why: {
          en: "Finds and updates Jira issues and Confluence pages.",
          ko: "Jira 이슈와 Confluence 문서를 찾고 고쳐요.",
          ja: "Jira の課題と Confluence のページを探して更新します。",
          zh: "查找并更新 Jira 事务和 Confluence 页面。",
        },
        needs: account("Atlassian"),
      },
    ],
  },
];

// Only what the catalog still has and does not flag as high risk; a goal without picks goes too.
export function offered<C extends { name: string; signalLevel: string | null }>(cards: C[], goals = GOALS) {
  const ok = new Map(cards.filter((c) => c.signalLevel !== "high").map((c) => [c.name, c]));
  return goals.map((g) => ({ ...g, picks: g.picks.flatMap((p) => { const card = ok.get(p.name); return card ? [{ ...p, card }] : []; }) })).filter((g) => g.picks.length);
}

const count = GOALS.reduce((n, g) => n + g.picks.length, 0);
export const START: Record<Locale, { title: string; description: string; h1: string; lead: string; first: string; rules: string[]; needs: string; google: string; googleLink: string }> = {
  en: {
    title: `Best MCP servers for beginners: ${count} picks by what you want to do`,
    description: "New to MCP? Pick what you want to do and install one server. What each one needs, the risk signals found and how to install it in Claude Code, Cursor and others.",
    h1: "Not sure what to install?",
    lead: "Find what you want to do and install just one. Its page has the steps for your AI tool.",
    first: "First time? Start with Context7 if you write code, or Playwright if you don't. Neither needs a key.",
    rules: ["Many people use them, or the company behind the product makes them.", "Nobody pays to be on this page.", "Risk signals come from DuoM's latest check. No signals does not mean it is safe."],
    needs: "You need",
    google: "Gmail or Google Calendar? Claude already connects to them by itself.",
    googleLink: "How to connect them",
  },
  ko: {
    title: `MCP 추천: 처음 쓰는 사람을 위한 서버 ${count}개`,
    description: "MCP가 처음이라면 하고 싶은 일을 찾아 하나만 설치해 보세요. 서버마다 준비할 것과 위험 신호, Claude Code와 Cursor 설치 방법을 알려 줘요.",
    h1: "뭘 깔지 모르겠다면",
    lead: "하고 싶은 일을 찾아 하나만 깔아 보세요. 서버를 누르면 쓰는 AI 도구에 맞는 설치 방법이 나와요.",
    first: "처음이라면 이렇게 시작하세요. 코딩을 하면 Context7, 아니면 Playwright. 둘 다 키가 필요 없어요.",
    rules: ["많은 사람이 쓰거나, 제품을 만든 회사가 직접 만든 서버예요.", "돈을 받고 넣은 서버는 없어요.", "위험 신호는 DuoM이 가장 최근에 확인한 결과예요. 신호가 없다고 안전한 것은 아니에요."],
    needs: "준비할 것",
    google: "Gmail이나 구글 캘린더를 쓰고 싶다면, Claude에는 연결 기능이 이미 있어요.",
    googleLink: "연결하는 방법",
  },
  ja: {
    title: `MCP サーバーのおすすめ: 初めての人向け ${count} 選`,
    description: "MCP が初めてなら、やりたいことを選んで 1 つだけ入れてみてください。必要なもの、リスクシグナル、Claude Code や Cursor への追加方法がわかります。",
    h1: "何を入れるか迷ったら",
    lead: "やりたいことを見つけて、1 つだけ入れてみてください。サーバーを開くと、お使いの AI ツールに合った手順があります。",
    first: "初めてなら、コードを書く人は Context7、書かない人は Playwright から。どちらもキーは不要です。",
    rules: ["多くの人が使っているか、製品の会社自身が作ったサーバーです。", "お金をもらって載せたサーバーはありません。", "リスクシグナルは DuoM の最新の確認結果です。シグナルがなくても安全とは限りません。"],
    needs: "必要なもの",
    google: "Gmail や Google カレンダーなら、Claude に連携機能がすでにあります。",
    googleLink: "連携の方法",
  },
  zh: {
    title: `MCP 服务器推荐：适合新手的 ${count} 个`,
    description: "刚接触 MCP？先找到想做的事，只安装一个试试。这里写明每个服务器需要什么、有哪些风险信号，以及如何安装到 Claude Code 和 Cursor。",
    h1: "不知道装什么？",
    lead: "找到你想做的事，先只装一个。点开服务器，就能看到适合你的 AI 工具的安装步骤。",
    first: "第一次用？写代码选 Context7，不写代码选 Playwright，两个都不需要密钥。",
    rules: ["使用的人多，或由产品公司自己制作。", "没有任何服务器是付费放上来的。", "风险信号来自 DuoM 最近一次检查。没有信号并不代表安全。"],
    needs: "需要准备",
    google: "想用 Gmail 或 Google 日历？Claude 已经自带连接功能。",
    googleLink: "连接方法",
  },
};
export const GOOGLE_HELP = "https://support.claude.com/en/articles/10166901-use-google-workspace-connectors";
