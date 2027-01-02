import type { Locale } from "./i18n/config";

// The home page's own words. Only the home page needs them, so they stay out of the dictionaries every page sends.
const en = {
  title: "See inside before you install.",
  sub: "DuoM is where you find, check and install add-ons for AI coding tools such as Claude Code and Cursor.",
  search: "Search",
  placeholder: "Notion, Slack, database…",
  often: "Often searched",
  findings: ["This version has a known security vulnerability", "A key is written in plain text in this file", "Not pinned: it can change each time it starts"],
  checkMine: "Check my servers",
  careTitle: "Checked, pinned, and easy to undo.",
  // In the order of CARE in app/home.tsx.
  care: [
    { name: "Reads down to the code", text: "Registry data, known vulnerabilities, npm and PyPI package code, direct dependencies, and what open remote servers tell your agent." },
    { name: "Installs the version it checked", text: "npm and PyPI packages go in with a fixed version, so nothing new runs until you choose it." },
    { name: "Can be undone", text: "The DuoM CLI backs up your config before it writes. Take back the last change, or remove one server." },
    { name: "Your keys stay with you", text: "A check sends package names, versions and server addresses. Key values never leave your computer." },
  ],
  how: "How we check",
  worksWith: "Works with {tools}.",
  inAgent: "Use DuoM inside Claude or Codex",
  onGitHub: "See the code on GitHub",
  kindsTitle: "Four things you can add to your AI tool.",
  seeAll: "See all {n}",
  popular: "MCP servers people use most",
  weekly: "{n} downloads a week",
  demo: {
    alt: "DuoM at work: it picks Playwright MCP from the list, checks its registry data, known vulnerabilities and code, then takes a pasted config and shows its problems and the versions to use.",
    steps: [
      { name: "Choose", text: "Browse by use or by topic" },
      { name: "Read", text: "Registry, known flaws, code" },
      { name: "Paste", text: "The config you use, no sign-in" },
      { name: "Check", text: "Problems, and versions to use" },
    ],
    read: ["Registry data", "Known vulnerabilities", "Package code"],
    ok: "Checked",
    none: "No risk signals",
    note: "No signals does not mean it is safe.",
    keys: "Your keys stay in this browser.",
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
  findings: ["이 버전에 알려진 보안 취약점이 있어요", "이 파일에 키가 그대로 적혀 있어요", "버전이 고정되지 않아 시작할 때마다 바뀔 수 있어요"],
  checkMine: "내 서버 검사하기",
  careTitle: "확인하고, 고정하고, 되돌릴 수 있게.",
  // In the order of CARE in app/home.tsx.
  care: [
    { name: "코드까지 읽어요", text: "레지스트리 정보, 알려진 취약점, npm·PyPI 패키지 코드, 직접 의존성, 공개된 원격 서버의 도구 설명까지 확인해요." },
    { name: "확인한 버전으로 설치해요", text: "npm·PyPI 패키지는 버전을 고정해서 설치해요. 직접 바꾸기 전에는 새 버전이 실행되지 않아요." },
    { name: "되돌릴 수 있어요", text: "DuoM CLI는 설정을 백업한 뒤에 바꿔요. 마지막 변경을 되돌리거나 서버 하나만 뺄 수 있어요." },
    { name: "키는 보내지 않아요", text: "검사할 때는 패키지 이름, 버전, 서버 주소만 보내요. 키 값은 내 컴퓨터를 떠나지 않아요." },
  ],
  how: "검사 방법",
  worksWith: "{tools}에서 쓸 수 있어요.",
  inAgent: "Claude나 Codex 안에서 DuoM 쓰기",
  onGitHub: "GitHub에서 코드 보기",
  kindsTitle: "AI 도구에 더할 수 있는 네 가지",
  seeAll: "{n}개 모두 보기",
  popular: "많이 쓰는 MCP 서버",
  weekly: "주간 다운로드 {n}",
  demo: {
    alt: "DuoM이 동작하는 모습: 목록에서 Playwright MCP를 고르고, 레지스트리 정보와 알려진 취약점과 코드를 확인한 뒤, 붙여 넣은 설정에서 문제와 바꿀 버전을 찾아요.",
    steps: [
      { name: "고르기", text: "인기순이나 분야로 찾아요" },
      { name: "확인", text: "등록 정보, 취약점, 코드를 봐요" },
      { name: "붙여넣기", text: "쓰던 설정 그대로, 가입 없이" },
      { name: "검사", text: "문제와 바꿀 버전을 알려 줘요" },
    ],
    read: ["레지스트리 정보", "알려진 취약점", "패키지 코드"],
    ok: "확인함",
    none: "위험 신호 없음",
    note: "신호가 없다고 안전한 것은 아니에요.",
    keys: "키는 이 브라우저 밖으로 나가지 않아요.",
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
  placeholder: "Notion、Slack、DB…",
  often: "よく探されるもの",
  findings: ["このバージョンには既知の脆弱性があります", "このファイルにキーがそのまま書かれています", "バージョンが固定されておらず、起動のたびに変わる可能性があります"],
  checkMine: "使っているサーバーを検査",
  careTitle: "確認して、固定して、元に戻せる。",
  // In the order of CARE in app/home.tsx.
  care: [
    { name: "コードまで読みます", text: "レジストリ情報、既知の脆弱性、npm・PyPI パッケージのコード、直接の依存パッケージ、公開リモートサーバーのツール説明まで確認します。" },
    { name: "確認したバージョンを入れます", text: "npm・PyPI パッケージはバージョンを固定してインストールします。自分で変えるまで、新しい版は実行されません。" },
    { name: "元に戻せます", text: "DuoM CLI は設定をバックアップしてから書き込みます。直前の変更を戻すことも、サーバーを 1 つだけ外すこともできます。" },
    { name: "キーは送りません", text: "検査で送るのはパッケージ名、バージョン、サーバーのアドレスだけです。キーの値はパソコンの外に出ません。" },
  ],
  how: "検査の方法",
  worksWith: "{tools} で使えます。",
  inAgent: "Claude や Codex の中で DuoM を使う",
  onGitHub: "GitHub でコードを見る",
  kindsTitle: "AI ツールに追加できる 4 つのもの",
  seeAll: "{n} 件をすべて見る",
  popular: "よく使われている MCP サーバー",
  weekly: "週間ダウンロード {n}",
  demo: {
    alt: "DuoM の動き: 一覧から Playwright MCP を選び、レジストリ情報、既知の脆弱性、コードを確認し、貼り付けた設定から問題と使うべきバージョンを見つけます。",
    steps: [
      { name: "選ぶ", text: "人気順や分野から探せます" },
      { name: "確認", text: "登録情報、脆弱性、コード" },
      { name: "貼り付け", text: "今の設定のまま、登録不要" },
      { name: "検査", text: "問題と使うべきバージョン" },
    ],
    read: ["レジストリ情報", "既知の脆弱性", "パッケージのコード"],
    ok: "確認済み",
    none: "リスクシグナルなし",
    note: "シグナルがないことは、安全という意味ではありません。",
    keys: "キーはこのブラウザーの外に出ません。",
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
  title: "安装之前，\u200b先\u2060看\u2060清\u2060里\u2060面\u2060。",
  sub: "在这里为 Claude Code、Cursor 等 AI 编程工具查找、检查并安装扩展。",
  search: "搜索",
  placeholder: "Notion、Slack、数据库…",
  often: "常用搜索",
  findings: ["此版本存在已知安全漏洞", "此文件中以明文写着密钥", "未固定版本，每次启动都可能变化"],
  checkMine: "检查我的服务器",
  careTitle: "先检查，再固定版本，还能撤销。",
  // In the order of CARE in app/home.tsx.
  care: [
    { name: "一直看到代码", text: "检查注册表信息、已知漏洞、npm 和 PyPI 包的代码、直接依赖，以及公开远程服务器的工具说明。" },
    { name: "安装检查过的版本", text: "npm 和 PyPI 包会以固定版本安装。在你主动更改之前，不会运行新版本。" },
    { name: "可以撤销", text: "DuoM CLI 会先备份配置再写入。可以撤销上一次更改，也可以只移除一个服务器。" },
    { name: "密钥不会发送", text: "检查时只发送包名、版本和服务器地址。密钥的值不会离开你的电脑。" },
  ],
  how: "检查方法",
  worksWith: "可用于 {tools}。",
  inAgent: "在 Claude 或 Codex 中使用 DuoM",
  onGitHub: "在 GitHub 查看代码",
  kindsTitle: "可以添加到 AI 工具的四种内容",
  seeAll: "查看全部 {n} 个",
  popular: "最常用的 MCP 服务器",
  weekly: "每周下载 {n}",
  demo: {
    alt: "DuoM 的工作过程：从列表中选择 Playwright MCP，检查注册表信息、已知漏洞和代码，再从粘贴的配置中找出问题和该用的版本。",
    steps: [
      { name: "选择", text: "按热度或领域查找" },
      { name: "查看", text: "注册信息、漏洞和代码" },
      { name: "粘贴", text: "现有配置直接粘贴，无需注册" },
      { name: "检查", text: "找出问题和该用的版本" },
    ],
    read: ["注册表信息", "已知漏洞", "软件包代码"],
    ok: "已检查",
    none: "没有风险信号",
    note: "没有信号并不代表安全。",
    keys: "密钥不会离开此浏览器。",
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
