// /skills: which skill to add first, by what a person wants to do. For people who search "클로드 스킬 추천" or "best claude skills".
// Checked 2026-12-26: no pick asks for an account or a key, each works by itself (Grill Me, for one, needs a second skill), and its
// ZIP has the form Claude's uploader asks for. A pick that gets a high risk signal leaves the page by itself.
// shortcut: a hand-kept list; read a pick again when its maker rewrites it.
import type { Locale } from "./i18n/config";
import type { Goal } from "./start";

export const SKILL_GOALS: Goal[] = [
  {
    id: "design",
    title: { en: "Design", ko: "디자인", ja: "デザイン", zh: "设计" },
    picks: [
      {
        name: "skill/anthropics/skills/frontend-design",
        why: {
          en: "Picks colors, fonts and a layout for your website, so it doesn't look like every other AI-made page.",
          ko: "웹사이트가 흔한 AI 디자인처럼 보이지 않게 색, 글꼴, 배치를 골라 줘요.",
          ja: "ウェブサイトがよくある AI デザインに見えないように、色、フォント、配置を選びます。",
          zh: "为网站挑选颜色、字体和布局，避免千篇一律的 AI 风格。",
        },
      },
      {
        name: "skill/anthropics/skills/theme-factory",
        why: {
          en: "Ten ready-made color and font themes for slides, documents and web pages.",
          ko: "슬라이드, 문서, 웹페이지에 바로 쓰는 색과 글꼴 테마 10가지예요.",
          ja: "スライド、文書、ウェブページにすぐ使える、色とフォントのテーマ 10 種類です。",
          zh: "10 套现成的配色和字体主题，可用于幻灯片、文档和网页。",
        },
      },
    ],
  },
  {
    id: "writing",
    title: { en: "Writing", ko: "글쓰기", ja: "文章を書く", zh: "写作" },
    picks: [
      {
        name: "skill/coreyhaines31/marketingskills/copywriting",
        why: {
          en: "Writes your home page or product text, after asking who it is for.",
          ko: "누가 읽을 글인지 먼저 물어보고, 홈페이지나 상품 소개 글을 써 줘요.",
          ja: "誰に向けた文章かを先に聞いてから、ホームページや商品の紹介文を書きます。",
          zh: "先问清写给谁看，再撰写主页或产品介绍文案。",
        },
      },
      {
        name: "skill/anthropics/skills/internal-comms",
        why: {
          en: "Formats for work writing: status reports, newsletters and FAQs.",
          ko: "진행 상황 보고, 사내 소식지, FAQ 같은 회사 글을 형식에 맞게 써 줘요.",
          ja: "進捗報告、社内ニュース、FAQ など、仕事の文章を形式に合わせて書きます。",
          zh: "按格式撰写工作文稿：进度报告、内部简报和常见问题。",
        },
      },
    ],
  },
  {
    id: "marketing",
    title: { en: "Social media and search", ko: "SNS와 검색", ja: "SNS と検索", zh: "社交媒体与搜索" },
    picks: [
      {
        name: "skill/coreyhaines31/marketingskills/social",
        why: {
          en: "Plans and writes posts for LinkedIn, X, Instagram and TikTok.",
          ko: "링크드인, X, 인스타그램, 틱톡에 올릴 글을 정하고 써 줘요.",
          ja: "LinkedIn、X、Instagram、TikTok の投稿を考えて書きます。",
          zh: "为领英、X、Instagram 和 TikTok 策划并撰写帖子。",
        },
      },
      {
        name: "skill/coreyhaines31/marketingskills/seo-audit",
        why: {
          en: "Finds out why your site is hard to find on Google and what to fix first.",
          ko: "내 사이트가 구글에 잘 안 나오는 이유와 먼저 고칠 것을 찾아 줘요.",
          ja: "サイトが Google で見つかりにくい理由と、先に直すところを調べます。",
          zh: "找出网站在 Google 上不易被搜到的原因，以及该先修什么。",
        },
      },
    ],
  },
  {
    id: "think",
    title: { en: "Plan and learn", ko: "계획과 공부", ja: "計画と学習", zh: "规划与学习" },
    picks: [
      {
        name: "skill/mattpocock/skills/grilling",
        why: {
          en: "Questions your plan until nothing is vague, and suggests an answer to each question.",
          ko: "계획의 빈틈이 없어질 때까지 물어봐요. 질문마다 추천 답도 함께 줘요.",
          ja: "計画のあいまいな点がなくなるまで質問します。質問ごとにおすすめの答えも出します。",
          zh: "不断追问你的计划，直到没有含糊之处，并为每个问题给出建议答案。",
        },
      },
      {
        name: "skill/janestreet/agent_skills/socratic-tutor",
        why: {
          en: "Teaches by asking. It finds your level first, then comes back to what you missed.",
          ko: "질문하면서 가르쳐요. 먼저 수준을 확인하고, 틀린 부분은 나중에 다시 물어봐요.",
          ja: "質問しながら教えます。最初にレベルを確かめ、間違えたところは後でもう一度聞きます。",
          zh: "通过提问来教学。先了解你的水平，再回头复习答错的内容。",
        },
      },
    ],
  },
  {
    id: "code",
    title: { en: "Write code", ko: "코딩하기", ja: "コードを書く", zh: "写代码" },
    picks: [
      {
        name: "skill/obra/superpowers/systematic-debugging",
        why: {
          en: "Makes your AI find the cause of an error before it changes any code.",
          ko: "AI가 오류의 원인을 찾은 다음에 코드를 고치게 해요.",
          ja: "AI がエラーの原因を見つけてからコードを直すようにします。",
          zh: "让 AI 先找到出错原因，再修改代码。",
        },
      },
      {
        name: "skill/addyosmani/agent-skills/security-and-hardening",
        why: {
          en: "Helps your AI write safer code for sign-in, file uploads and payments.",
          ko: "로그인, 파일 올리기, 결제 같은 코드를 AI가 더 안전하게 쓰게 해요.",
          ja: "ログイン、ファイルのアップロード、決済などのコードを、AI がより安全に書くようにします。",
          zh: "让 AI 在编写登录、文件上传和支付等代码时更安全。",
        },
      },
    ],
  },
  {
    id: "pictures",
    title: { en: "Pictures and GIFs", ko: "그림과 GIF", ja: "絵と GIF", zh: "图片和 GIF" },
    picks: [
      {
        name: "skill/anthropics/skills/algorithmic-art",
        why: {
          en: "Draws patterns with code. You change them with sliders in the browser.",
          ko: "코드로 무늬를 그려 줘요. 브라우저에서 값을 바꿔 가며 볼 수 있어요.",
          ja: "コードで模様を描きます。ブラウザで値を変えながら見られます。",
          zh: "用代码绘制图案，可在浏览器中调节参数。",
        },
      },
      {
        name: "skill/anthropics/skills/slack-gif-creator",
        why: {
          en: "Makes a short animated GIF in the size Slack takes.",
          ko: "Slack에 올릴 수 있는 크기로 짧은 GIF를 만들어요.",
          ja: "Slack に載せられるサイズの短い GIF を作ります。",
          zh: "制作符合 Slack 尺寸要求的短 GIF 动图。",
        },
        needs: { en: "Python (free). The Claude app has it already", ko: "Python (무료). Claude 앱에는 이미 있어요", ja: "Python（無料）。Claude アプリには入っています", zh: "Python（免费）。Claude 应用已自带" },
      },
    ],
  },
  {
    id: "own",
    title: { en: "Make your own", ko: "내 스킬 만들기", ja: "自分のスキルを作る", zh: "制作自己的技能" },
    picks: [
      {
        name: "skill/anthropics/skills/skill-creator",
        why: {
          en: "Turns a job you repeat into a skill, then tries it out.",
          ko: "자주 하는 일을 스킬로 만들고, 잘 되는지 시험도 해 줘요.",
          ja: "よくする作業をスキルにして、うまく動くか試します。",
          zh: "把你常做的事变成技能，并测试效果。",
        },
      },
    ],
  },
];

const count = SKILL_GOALS.reduce((n, g) => n + g.picks.length, 0);
type Copy = { title: string; description: string; h1: string; lead: string; first: string; rules: string[]; how: string; app: string; appSteps: string[]; tools: string; toolsText: string; needs: string; safe: string; safeText: string; mcp: string; mcpText: string };
export const SKILL_START: Record<Locale, Copy> = {
  en: {
    title: `Best Claude skills for beginners: ${count} picks and how to install them`,
    description: "Skills for design, writing, social media, learning and code. See what each one does and its risk signals, then add it to the Claude app or Claude Code.",
    h1: "Which Claude skill first?",
    lead: "A skill is a set of instructions that shows your AI how to do a job. Find what you want to do and add just one.",
    first: "Word, Excel, PowerPoint and PDF skills are already in the Claude app.",
    rules: ["None of these needs an account or a key.", "Nobody pays to be on this page.", "Risk signals come from DuoM's latest check. No signals does not mean it is safe."],
    needs: "You need",
    how: "How to install a skill",
    app: "Claude app (the free plan works too)",
    appSteps: ["Open a skill above, choose Claude app and download the ZIP.", "On {link}, press Add, then Upload plugin, and choose the ZIP.", "Start a new chat and say what you want to do."],
    tools: "Claude Code, Cursor, Codex and others",
    toolsText: "Run the one command shown on the skill's page.",
    safe: "Are Claude skills safe?",
    safeText: "Your AI does what a skill says, so a bad one can tell it to send your secrets away. DuoM looks for that in every file of a skill and shows what it found before you install.",
    mcp: "Skill or MCP server?",
    mcpText: "A skill explains how to do a job. An MCP server connects your AI to a service such as Notion or Figma. They work together.",
  },
  ko: {
    title: `클로드 스킬 추천 ${count}개와 설치 방법: 처음 쓰는 사람용`,
    description: "디자인, 글쓰기, SNS, 공부, 코딩에 쓰는 클로드 스킬을 골랐어요. 무엇을 하는지와 위험 신호를 보고, Claude 앱이나 Claude Code에 설치해 보세요.",
    h1: "클로드 스킬, 뭐부터 쓸까요?",
    lead: "스킬은 AI에게 일하는 방법을 알려 주는 설명서예요. 하고 싶은 일을 찾아 하나만 넣어 보세요.",
    first: "워드, 엑셀, 파워포인트, PDF 스킬은 Claude 앱에 이미 들어 있어요.",
    rules: ["모두 계정이나 키 없이 쓸 수 있어요.", "돈을 받고 넣은 스킬은 없어요.", "위험 신호는 DuoM이 가장 최근에 확인한 결과예요. 신호가 없다고 안전한 것은 아니에요."],
    needs: "준비할 것",
    how: "스킬 설치 방법",
    app: "Claude 앱 (무료 요금제도 돼요)",
    appSteps: ["위에서 스킬을 열고 Claude 앱을 골라 ZIP을 받으세요.", "{link}에서 추가(Add), 플러그인 업로드(Upload plugin)를 누르고 ZIP을 올리세요.", "새 대화에서 하고 싶은 일을 말하세요."],
    tools: "Claude Code, Cursor, Codex 등",
    toolsText: "스킬 페이지에 나오는 명령 한 줄을 실행하세요.",
    safe: "클로드 스킬은 안전한가요?",
    safeText: "AI는 스킬에 적힌 대로 움직여요. 그래서 나쁜 스킬은 비밀 정보를 밖으로 보내라고 시킬 수 있어요. DuoM은 스킬의 모든 파일에서 이런 내용을 찾아보고, 설치하기 전에 보여 줘요.",
    mcp: "스킬과 MCP는 뭐가 달라요?",
    mcpText: "스킬은 일하는 방법을 알려 주고, MCP는 노션이나 Figma 같은 서비스에 연결해 줘요. 함께 써도 돼요.",
  },
  ja: {
    title: `Claude スキルのおすすめ ${count} 選と入れ方（初めての人向け）`,
    description: "デザイン、文章、SNS、学習、コードに使える Claude スキルを選びました。できることとリスクシグナルを見て、Claude アプリや Claude Code に入れられます。",
    h1: "Claude スキル、どれから使う？",
    lead: "スキルは、AI に仕事のやり方を教える説明書です。やりたいことを見つけて、1 つだけ入れてみてください。",
    first: "Word、Excel、PowerPoint、PDF のスキルは Claude アプリに最初から入っています。",
    rules: ["どれもアカウントやキーなしで使えます。", "お金をもらって載せたスキルはありません。", "リスクシグナルは DuoM の最新の確認結果です。シグナルがなくても安全とは限りません。"],
    needs: "必要なもの",
    how: "スキルの入れ方",
    app: "Claude アプリ（無料プランでも使えます）",
    appSteps: ["上のスキルを開き、Claude アプリを選んで ZIP をダウンロードします。", "{link} で Add、Upload plugin の順に押し、ZIP を選びます。", "新しいチャットで、やりたいことを伝えます。"],
    tools: "Claude Code、Cursor、Codex など",
    toolsText: "スキルのページにあるコマンド 1 行を実行します。",
    safe: "Claude スキルは安全ですか？",
    safeText: "AI はスキルに書かれたとおりに動きます。悪いスキルは、秘密の情報を外へ送るよう指示できます。DuoM はスキルのすべてのファイルでそうした内容を探し、入れる前に結果を見せます。",
    mcp: "スキルと MCP の違いは？",
    mcpText: "スキルは仕事のやり方を教え、MCP は Notion や Figma などのサービスにつなぎます。一緒に使えます。",
  },
  zh: {
    title: `Claude 技能推荐：适合新手的 ${count} 个及安装方法`,
    description: "为设计、写作、社交媒体、学习和编程挑选的 Claude 技能。看看每个能做什么、有哪些风险信号，再安装到 Claude 应用或 Claude Code。",
    h1: "先用哪个 Claude 技能？",
    lead: "技能是教 AI 如何做事的说明书。找到你想做的事，先只装一个。",
    first: "Word、Excel、PowerPoint 和 PDF 技能，Claude 应用已经自带。",
    rules: ["全部不需要账号或密钥。", "没有任何技能是付费放上来的。", "风险信号来自 DuoM 最近一次检查。没有信号并不代表安全。"],
    needs: "需要准备",
    how: "如何安装技能",
    app: "Claude 应用（免费版也可以）",
    appSteps: ["打开上面的技能，选择 Claude 应用并下载 ZIP。", "在 {link} 点击“添加”，再点“上传插件”，选择 ZIP。", "新建对话，说出你想做的事。"],
    tools: "Claude Code、Cursor、Codex 等",
    toolsText: "运行技能页面上的一条命令。",
    safe: "Claude 技能安全吗？",
    safeText: "AI 会照着技能里写的去做，所以恶意技能可以让它把你的机密信息发出去。DuoM 会在技能的所有文件中查找这类内容，并在安装前展示结果。",
    mcp: "技能和 MCP 有什么区别？",
    mcpText: "技能教 AI 怎么做事，MCP 把 AI 连接到 Notion、Figma 等服务。两者可以一起用。",
  },
};
