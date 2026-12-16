import type { Locale } from "./i18n/config";

// The home page's own words. Only the home page needs them, so they stay out of the dictionaries every page sends.
const en = {
  title: "See inside before you install.",
  sub: "DuoM is where you find, check and install add-ons for AI coding tools such as Claude Code and Cursor.",
  search: "Search",
  placeholder: "Notion, Slack, database…",
  often: "Often searched",
  findings: ["This version has a known security vulnerability", "A key is written in plain text in a project file", "No version pinned: it can change each time it starts"],
  checkMine: "Check my config",
  how: "How we check",
  worksWith: "Works with {tools}.",
  inAgent: "Use DuoM inside Claude or Codex",
  kindsTitle: "Four things you can add to your AI tool.",
  seeAll: "See all {n}",
  popular: "MCP servers people use most",
  weekly: "{n} downloads a week",
  demo: {
    alt: "DuoM at work: it picks Playwright MCP from the list, checks its registry data, known vulnerabilities and code, installs it with one command, and finds a risk among servers already in use.",
    steps: ["Choose", "Read", "Install", "Check"],
    read: ["Registry data", "Known vulnerabilities", "Package code"],
    ok: "Checked",
    none: "No risk signals",
    note: "No signals does not mean it is safe.",
  },
  chat: {
    ask: "Checkout is failing. Find out why, fix it and tell the team.",
    // One line for each of HOME_TOOLS in lib/catalog.ts.
    did: ["Found the cause", "Opened a pull request", "Updated the issue", "Posted in #payments"],
  },
  installs: "{n} installs",
  parts: "{n} parts, one command",
  risk: {
    title: "Every dot is an MCP server.",
    text: "{total} servers are in DuoM today. The colored ones carry a risk signal, such as a known vulnerability. No signal does not mean a server is safe.",
  },
  endTitle: "Start with the servers you already use.",
  endText: "It takes one command. Your config is not changed, and keys and file paths are never sent.",
};
export type HomeText = typeof en;

const ko: HomeText = {
  title: "설치하기 전에 속까지 확인하세요.",
  sub: "Claude Code, Cursor 같은 AI 코딩 도구에 붙이는 확장 기능을 찾고, 검사하고, 설치하는 곳이에요.",
  search: "검색",
  placeholder: "노션, 슬랙, 데이터베이스…",
  often: "자주 찾는 것",
  findings: ["이 버전에 알려진 보안 취약점이 있어요", "프로젝트 파일에 키가 그대로 적혀 있어요", "버전이 고정되지 않아 시작할 때마다 바뀔 수 있어요"],
  checkMine: "내 설정 검사하기",
  how: "검사 방법",
  worksWith: "{tools}에서 쓸 수 있어요.",
  inAgent: "Claude나 Codex 안에서 DuoM 쓰기",
  kindsTitle: "AI 도구에 더할 수 있는 네 가지",
  seeAll: "{n}개 모두 보기",
  popular: "많이 쓰는 MCP 서버",
  weekly: "주간 다운로드 {n}",
  demo: {
    alt: "DuoM이 동작하는 모습: 목록에서 Playwright MCP를 고르고, 레지스트리 정보와 알려진 취약점과 코드를 확인하고, 명령 한 줄로 설치한 뒤, 이미 쓰는 서버에서 위험 신호를 찾아요.",
    steps: ["고르기", "확인", "설치", "검사"],
    read: ["레지스트리 정보", "알려진 취약점", "패키지 코드"],
    ok: "확인함",
    none: "위험 신호 없음",
    note: "신호가 없다고 안전한 것은 아니에요.",
  },
  chat: {
    ask: "결제가 안 돼. 원인을 찾아서 고치고 팀에 알려 줘.",
    did: ["원인을 찾았어요", "풀 리퀘스트를 열었어요", "이슈를 업데이트했어요", "#payments에 글을 올렸어요"],
  },
  installs: "설치 {n}",
  parts: "구성 {n}개를 명령 한 줄로",
  risk: {
    title: "점 하나가 MCP 서버 하나예요.",
    text: "지금 DuoM에는 서버 {total}개가 있어요. 색이 있는 점은 알려진 취약점 같은 위험 신호가 있는 서버예요. 신호가 없다고 안전한 것은 아니에요.",
  },
  endTitle: "이미 쓰는 서버부터 검사해 보세요.",
  endText: "명령 한 줄이면 돼요. 설정은 바꾸지 않고, 키와 파일 경로는 보내지 않아요.",
};

const ja: HomeText = {
  title: "入れる前に、中身を確認。",
  sub: "Claude Code や Cursor に追加する拡張機能を探し、検査し、インストールできます。",
  search: "検索",
  placeholder: "Notion、Slack、データベース…",
  often: "よく探されるもの",
  findings: ["このバージョンには既知の脆弱性があります", "プロジェクトのファイルにキーがそのまま書かれています", "バージョンが固定されておらず、起動のたびに変わる可能性があります"],
  checkMine: "自分の設定を検査する",
  how: "検査の方法",
  worksWith: "{tools} で使えます。",
  inAgent: "Claude や Codex の中で DuoM を使う",
  kindsTitle: "AI ツールに追加できる 4 つのもの",
  seeAll: "{n} 件をすべて見る",
  popular: "よく使われている MCP サーバー",
  weekly: "週間ダウンロード {n}",
  demo: {
    alt: "DuoM の動き: 一覧から Playwright MCP を選び、レジストリ情報、既知の脆弱性、コードを確認し、コマンド 1 行でインストールし、すでに使っているサーバーからリスクを見つけます。",
    steps: ["選ぶ", "確認", "インストール", "検査"],
    read: ["レジストリ情報", "既知の脆弱性", "パッケージのコード"],
    ok: "確認済み",
    none: "リスクシグナルなし",
    note: "シグナルがないことは、安全という意味ではありません。",
  },
  chat: {
    ask: "決済が失敗している。原因を調べて直し、チームに知らせて。",
    did: ["原因を見つけました", "プルリクエストを作成しました", "課題を更新しました", "#payments に投稿しました"],
  },
  installs: "インストール {n}",
  parts: "{n} 個の構成をコマンド 1 行で",
  risk: {
    title: "点の一つひとつが MCP サーバーです。",
    text: "現在 DuoM には {total} 件のサーバーがあります。色の付いた点は、既知の脆弱性などのリスクシグナルがあるサーバーです。シグナルがなくても安全とは限りません。",
  },
  endTitle: "すでに使っているサーバーから検査しましょう。",
  endText: "コマンド 1 行で終わります。設定は変更せず、キーやファイルのパスも送信しません。",
};

const zh: HomeText = {
  title: "安装之前，先看清里面。",
  sub: "在这里为 Claude Code、Cursor 等 AI 编程工具查找、检查并安装扩展。",
  search: "搜索",
  placeholder: "Notion、Slack、数据库…",
  often: "常用搜索",
  findings: ["此版本存在已知安全漏洞", "项目文件中以明文写着密钥", "未固定版本，每次启动都可能变化"],
  checkMine: "检查我的配置",
  how: "检查方法",
  worksWith: "可用于 {tools}。",
  inAgent: "在 Claude 或 Codex 中使用 DuoM",
  kindsTitle: "可以添加到 AI 工具的四种内容",
  seeAll: "查看全部 {n} 个",
  popular: "最常用的 MCP 服务器",
  weekly: "每周下载 {n}",
  demo: {
    alt: "DuoM 的工作过程：从列表中选择 Playwright MCP，检查注册表信息、已知漏洞和代码，用一条命令安装，并在已使用的服务器中发现风险。",
    steps: ["选择", "查看", "安装", "检查"],
    read: ["注册表信息", "已知漏洞", "软件包代码"],
    ok: "已检查",
    none: "没有风险信号",
    note: "没有信号并不代表安全。",
  },
  chat: {
    ask: "支付失败了。找出原因，修好它，然后通知团队。",
    did: ["找到了原因", "创建了拉取请求", "更新了问题", "在 #payments 发布了消息"],
  },
  installs: "安装 {n}",
  parts: "{n} 个组成部分，一条命令",
  risk: {
    title: "每个点都是一个 MCP 服务器。",
    text: "DuoM 目前收录了 {total} 个服务器。有颜色的点表示该服务器有风险信号，例如已知漏洞。没有信号并不代表安全。",
  },
  endTitle: "先检查你已经在用的服务器。",
  endText: "只需一条命令。不会更改你的配置，也不会发送密钥和文件路径。",
};

export const HOME: Record<Locale, HomeText> = { en, ko, ja, zh };
