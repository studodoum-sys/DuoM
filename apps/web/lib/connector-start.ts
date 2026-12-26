// /connectors: which connector to add to the Claude app first, by what a person wants to do. For people who search
// "클로드 커넥터 추천" or "best claude connectors", most of whom use the app and no coding tool.
// Checked 2026-12-26 on each connector's page at claude.com/marketplace/plugins: every pick is made by the company behind the
// service, is on Claude's own list, and does what is written here. A pick that gets a high risk signal leaves the page by itself.
// shortcut: a hand-kept list; read a pick again when its maker changes it.
import type { Locale } from "./i18n/config";
import { account, type Goal } from "./start.ts";

export const CONNECTOR_GOALS: Goal[] = [
  {
    id: "draw",
    title: { en: "Draw and diagram", ko: "그림과 도표", ja: "絵と図", zh: "绘图和图表" },
    picks: [
      {
        name: "io.github.tldraw/tldraw",
        why: {
          en: "Draws a flowchart, mind map or sketch in the chat. You can change it by hand.",
          ko: "순서도, 마인드맵, 간단한 그림을 대화창에 그려 줘요. 직접 고칠 수도 있어요.",
          ja: "フローチャート、マインドマップ、簡単な絵をチャットに描きます。自分で直すこともできます。",
          zh: "在对话中画流程图、思维导图或草图，你也可以亲手修改。",
        },
        needs: { en: "Nothing", ko: "없음", ja: "なし", zh: "无" },
      },
      {
        name: "io.github.miroapp/mcp-server",
        why: {
          en: "Sums up a Miro board, or fills a new one with sticky notes, diagrams and tables.",
          ko: "Miro 보드를 요약하고, 새 보드에 메모, 도표, 표를 채워 줘요.",
          ja: "Miro のボードを要約し、新しいボードに付箋、図、表を作ります。",
          zh: "总结 Miro 白板，或在新白板上添加便签、图表和表格。",
        },
        needs: account("Miro"),
      },
    ],
  },
  {
    id: "design",
    title: { en: "Design", ko: "디자인", ja: "デザイン", zh: "设计" },
    picks: [
      {
        name: "com.canva.mcp/mcp",
        why: {
          en: "Makes a Canva design from your description, and finds and exports the ones you have.",
          ko: "말로 설명하면 Canva 디자인을 만들고, 내 디자인을 찾아서 내보내 줘요.",
          ja: "説明から Canva のデザインを作り、自分のデザインを探して書き出します。",
          zh: "根据描述制作 Canva 设计，也能查找并导出已有的设计。",
        },
        needs: account("Canva"),
      },
      {
        name: "com.figma.mcp/mcp",
        why: {
          en: "Reads a Figma design and turns it into code, or draws a diagram in FigJam.",
          ko: "Figma 디자인을 읽어 코드로 바꾸고, FigJam에 도표를 그려요.",
          ja: "Figma のデザインを読んでコードにし、FigJam に図を描きます。",
          zh: "读取 Figma 设计并转成代码，或在 FigJam 中绘制图表。",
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
    id: "notes",
    title: { en: "Notes and tables", ko: "메모와 표", ja: "メモと表", zh: "笔记和表格" },
    picks: [
      {
        name: "com.notion/mcp",
        why: {
          en: "Finds answers in your Notion pages, and saves the chat as a new page.",
          ko: "노션에서 필요한 내용을 찾고, 대화한 내용을 새 페이지로 저장해요.",
          ja: "Notion のページから答えを探し、チャットの内容を新しいページに保存します。",
          zh: "在 Notion 页面中查找答案，并把对话保存为新页面。",
        },
        needs: account("Notion"),
      },
      {
        name: "com.airtable/mcp",
        why: {
          en: "Answers questions about your Airtable tables, and adds or changes rows.",
          ko: "Airtable 표를 보고 질문에 답하고, 줄을 더하거나 고쳐요.",
          ja: "Airtable の表について質問に答え、行を足したり直したりします。",
          zh: "根据 Airtable 表格回答问题，并添加或修改记录。",
        },
        needs: account("Airtable"),
      },
    ],
  },
  {
    id: "tasks",
    title: { en: "To-dos", ko: "할 일 관리", ja: "やること管理", zh: "待办事项" },
    picks: [
      {
        name: "net.todoist/mcp",
        why: {
          en: "Finds, adds and completes your tasks in Todoist, and helps you plan the day.",
          ko: "Todoist의 할 일을 찾고, 더하고, 끝낸 것으로 표시해요. 하루 계획도 도와줘요.",
          ja: "Todoist のタスクを探し、追加し、完了にします。1 日の計画も手伝います。",
          zh: "查找、添加并完成 Todoist 中的任务，还能帮你安排一天。",
        },
        needs: account("Todoist"),
      },
      {
        name: "com.asana/mcp",
        why: {
          en: "Finds and updates your team's tasks and projects in Asana.",
          ko: "Asana에 있는 팀의 할 일과 프로젝트를 찾고 고쳐요.",
          ja: "Asana にあるチームのタスクとプロジェクトを探して更新します。",
          zh: "查找并更新团队在 Asana 中的任务和项目。",
        },
        needs: account("Asana"),
      },
    ],
  },
  {
    id: "meetings",
    title: { en: "Meetings", ko: "회의", ja: "会議", zh: "会议" },
    picks: [
      {
        name: "io.github.zoom/zoom-workspace",
        why: {
          en: "Searches your Zoom meetings and sums up what was said and what comes next.",
          ko: "Zoom 회의를 찾아서 나온 이야기와 다음 할 일을 정리해요.",
          ja: "Zoom の会議を探し、話した内容と次にやることをまとめます。",
          zh: "搜索 Zoom 会议，整理讨论内容和后续事项。",
        },
        needs: account("Zoom"),
      },
      {
        name: "ai.fireflies/fireflies",
        why: {
          en: "Finds who said what in calls Fireflies wrote down, from Zoom, Google Meet or Teams.",
          ko: "Fireflies가 받아 적은 Zoom, Google Meet, Teams 회의에서 누가 무슨 말을 했는지 찾아요.",
          ja: "Fireflies が書き起こした Zoom、Google Meet、Teams の会議から、誰が何を言ったかを探します。",
          zh: "在 Fireflies 记录的 Zoom、Google Meet、Teams 会议中查找谁说了什么。",
        },
        needs: account("Fireflies"),
      },
    ],
  },
  {
    id: "make",
    title: { en: "Make apps and automate", ko: "앱 만들기와 자동화", ja: "アプリ作りと自動化", zh: "制作应用和自动化" },
    picks: [
      {
        name: "dev.lovable/mcp",
        why: {
          en: "Builds a web app in Lovable from your description and puts it online.",
          ko: "말로 설명하면 Lovable에서 웹 앱을 만들고 인터넷에 올려 줘요.",
          ja: "説明から Lovable でウェブアプリを作り、公開します。",
          zh: "根据描述在 Lovable 中制作网页应用并发布上线。",
        },
        needs: account("Lovable"),
      },
      {
        name: "com.zapier/mcp",
        why: {
          en: "Connects thousands of apps, so you can send, save or post from the chat.",
          ko: "수천 개 앱을 이어 줘서, 대화하면서 보내고 저장하고 올릴 수 있어요.",
          ja: "何千ものアプリをつなぎ、チャットから送信、保存、投稿ができます。",
          zh: "连接数千个应用，在对话中就能发送、保存或发布。",
        },
        needs: account("Zapier"),
      },
    ],
  },
];

const count = CONNECTOR_GOALS.reduce((n, g) => n + g.picks.length, 0);
type Copy = {
  title: string; description: string; h1: string; lead: string; first: string; rules: string[]; needs: string;
  how: string; steps: string[]; plan: string; google: string; googleLink: string;
  other: string; otherText: string; otherLink: string; safe: string; safeText: string; what: string; whatText: string;
};
export const CONNECTOR_START: Record<Locale, Copy> = {
  en: {
    title: `Best Claude connectors for beginners: ${count} picks and how to add them`,
    description: "Connectors for drawing, design, notes, to-dos, meetings and automation. See what each one does, what it needs and its risk signals, then add it to the Claude app.",
    h1: "Which Claude connector first?",
    lead: "A connector lets Claude use a service such as Notion or Canva for you. Find what you want to do and add just one.",
    first: "First time? Start with tldraw. It draws right away, without an account.",
    rules: ["The company behind each service makes its connector, and Claude's own list has it.", "Nobody pays to be on this page.", "Risk signals come from DuoM's latest check. No signals does not mean it is safe."],
    needs: "You need",
    how: "How to add a connector to Claude",
    steps: ["Open a connector above, choose Claude app and press Open in Claude.", "Press Add or Connect, then sign in to the service.", "Start a new chat and say what you want, such as “Find last week's meeting notes in Notion.”"],
    plan: "It works on the free plan and in the web, computer and phone apps. On a company plan, an owner turns the connector on first.",
    google: "Gmail, Google Calendar and Google Drive are in Claude already.",
    googleLink: "How to connect them",
    other: "A service that is not on Claude's list",
    otherText: "Find its MCP server on DuoM and choose Claude app. If the server has an address, Claude opens with it filled in. The free plan takes one connector added this way.",
    otherLink: "Search MCP servers",
    safe: "Are Claude connectors safe?",
    safeText: "A connector can read what your account can read, and often change it too. Anthropic says that being on its list is not a security audit. Connect only services you trust, and disconnect the ones you stop using.",
    what: "Connector, MCP server or skill?",
    whatText: "Connector is the Claude app's name for an MCP server it is connected to. A skill connects to nothing: it teaches Claude how to do a job.",
  },
  ko: {
    title: `클로드 커넥터 추천 ${count}개와 연결 방법: 처음 쓰는 사람용`,
    description: "그림, 디자인, 메모, 할 일, 회의, 자동화에 쓰는 클로드 커넥터를 골랐어요. 무엇을 하는지, 준비할 것과 위험 신호를 보고 Claude 앱에 연결해 보세요.",
    h1: "클로드 커넥터, 뭐부터 쓸까요?",
    lead: "커넥터는 Claude가 노션이나 Canva 같은 서비스를 대신 쓰게 해 줘요. 하고 싶은 일을 찾아 하나만 연결해 보세요.",
    first: "처음이라면 tldraw부터 써 보세요. 계정 없이 바로 그려 줘요.",
    rules: ["모두 그 서비스를 만든 회사가 직접 만들었고, Claude 목록에 있어요.", "돈을 받고 넣은 커넥터는 없어요.", "위험 신호는 DuoM이 가장 최근에 확인한 결과예요. 신호가 없다고 안전한 것은 아니에요."],
    needs: "준비할 것",
    how: "클로드 커넥터 연결 방법",
    steps: ["위에서 커넥터를 열고, Claude 앱을 골라 ‘Claude에서 열기’를 누르세요.", "추가(Add)나 연결(Connect)을 누르고 그 서비스에 로그인하세요.", "새 대화에서 하고 싶은 일을 말하세요. 예: “노션에서 지난주 회의 메모 찾아 줘.”"],
    plan: "무료 요금제도 되고, 웹, 컴퓨터, 휴대폰 앱에서 모두 쓸 수 있어요. 회사 요금제라면 관리자가 먼저 켜야 해요.",
    google: "Gmail, 구글 캘린더, 구글 드라이브는 Claude에 이미 있어요.",
    googleLink: "연결하는 방법",
    other: "Claude 목록에 없는 서비스라면",
    otherText: "DuoM에서 그 서비스의 MCP 서버를 찾아 Claude 앱을 고르세요. 주소가 있는 서버는 주소가 채워진 채로 Claude가 열려요. 이렇게 추가하는 커넥터는 무료 요금제에서 하나만 돼요.",
    otherLink: "MCP 서버 찾기",
    safe: "클로드 커넥터는 안전한가요?",
    safeText: "커넥터는 내 계정으로 볼 수 있는 것을 읽고, 바꾸기도 해요. Anthropic도 목록에 있다고 보안 검사를 통과한 것은 아니라고 해요. 믿는 서비스만 연결하고, 안 쓰는 것은 연결을 끊으세요.",
    what: "커넥터, MCP, 스킬은 뭐가 달라요?",
    whatText: "커넥터는 Claude 앱에 연결한 MCP 서버를 부르는 이름이에요. 스킬은 어디에도 연결하지 않고, 일하는 방법을 알려 줘요.",
  },
  ja: {
    title: `Claude コネクタのおすすめ ${count} 選とつなぎ方（初めての人向け）`,
    description: "絵、デザイン、メモ、やること、会議、自動化に使える Claude コネクタを選びました。できること、必要なもの、リスクシグナルを見て、Claude アプリにつなげられます。",
    h1: "Claude コネクタ、どれから使う？",
    lead: "コネクタがあると、Claude が Notion や Canva などのサービスを代わりに使えます。やりたいことを見つけて、1 つだけつないでみてください。",
    first: "初めてなら tldraw から。アカウントなしですぐに描けます。",
    rules: ["どれもサービスの会社自身が作り、Claude のリストに載っています。", "お金をもらって載せたコネクタはありません。", "リスクシグナルは DuoM の最新の確認結果です。シグナルがなくても安全とは限りません。"],
    needs: "必要なもの",
    how: "Claude コネクタのつなぎ方",
    steps: ["上のコネクタを開き、Claude アプリを選んで「Claude で開く」を押します。", "追加（Add）または接続（Connect）を押し、そのサービスにログインします。", "新しいチャットで、やりたいことを伝えます。例：「Notion で先週の会議メモを探して」"],
    plan: "無料プランでも使え、ウェブ、パソコン、スマートフォンのアプリで動きます。会社のプランでは、先に管理者が有効にします。",
    google: "Gmail、Google カレンダー、Google ドライブは Claude に最初からあります。",
    googleLink: "連携の方法",
    other: "Claude のリストにないサービスなら",
    otherText: "DuoM でそのサービスの MCP サーバーを探し、Claude アプリを選びます。アドレスのあるサーバーなら、入力済みの画面が Claude で開きます。この方法で追加できるのは、無料プランでは 1 つだけです。",
    otherLink: "MCP サーバーを探す",
    safe: "Claude コネクタは安全ですか？",
    safeText: "コネクタは、自分のアカウントで見られるものを読み、変更することもあります。Anthropic も、リストにあることはセキュリティ監査ではないとしています。信頼できるサービスだけをつなぎ、使わなくなったら切断してください。",
    what: "コネクタ、MCP、スキルの違いは？",
    whatText: "コネクタは、Claude アプリにつないだ MCP サーバーの呼び名です。スキルはどこにもつながず、仕事のやり方を教えます。",
  },
  zh: {
    title: `Claude 连接器推荐：适合新手的 ${count} 个及连接方法`,
    description: "为绘图、设计、笔记、待办、会议和自动化挑选的 Claude 连接器。看看每个能做什么、需要什么、有哪些风险信号，再连接到 Claude 应用。",
    h1: "先用哪个 Claude 连接器？",
    lead: "有了连接器，Claude 就能替你使用 Notion、Canva 等服务。找到你想做的事，先只连接一个。",
    first: "第一次用？从 tldraw 开始，不需要账号就能画图。",
    rules: ["每个连接器都由该服务的公司自己制作，并在 Claude 的列表中。", "没有任何连接器是付费放上来的。", "风险信号来自 DuoM 最近一次检查。没有信号并不代表安全。"],
    needs: "需要准备",
    how: "如何连接 Claude 连接器",
    steps: ["打开上面的连接器，选择 Claude 应用，再点击“在 Claude 中打开”。", "点击“添加”（Add）或“连接”（Connect），然后登录该服务。", "新建对话，说出你想做的事，例如“在 Notion 里找上周的会议记录”。"],
    plan: "免费版也能用，网页、电脑和手机应用都支持。公司版需要管理员先启用。",
    google: "Gmail、Google 日历和 Google 云端硬盘，Claude 已经自带。",
    googleLink: "连接方法",
    other: "服务不在 Claude 的列表中？",
    otherText: "在 DuoM 找到该服务的 MCP 服务器，选择 Claude 应用。如果服务器有地址，Claude 会打开并自动填好。免费版只能添加一个这样的连接器。",
    otherLink: "查找 MCP 服务器",
    safe: "Claude 连接器安全吗？",
    safeText: "连接器可以读取你的账号能看到的内容，往往还能修改。Anthropic 也说明，进入列表并不等于通过了安全审计。只连接你信任的服务，不再使用时请断开。",
    what: "连接器、MCP 和技能有什么区别？",
    whatText: "连接器是 Claude 应用对已连接的 MCP 服务器的叫法。技能不连接任何服务，而是教 Claude 怎么做事。",
  },
};
