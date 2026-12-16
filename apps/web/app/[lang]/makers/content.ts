import type { Locale } from "@/lib/i18n/config";

// Every claim here mirrors code: lib/derive.ts (listing rule), lib/icons.ts (icon order),
// lib/popularity-score.ts (score parts), lib/content/skills.ts (skill import), .github/workflows/jobs.yml (daily sync).
export type MakersContent = {
  lead: string;
  pathsTitle: string;
  paths: { tag: string; title: string; steps: string[]; code?: string; note: string }[];
  shownTitle: string;
  shown: { title: string; body: string }[];
  nowTitle: string;
  now: string[];
  soonTitle: string;
  soon: string[];
  joinTitle: string;
};

const en: MakersContent = {
  lead: "You don't sign up to be listed. DuoM reads the official MCP registry and open-source skill repositories every day, so if your work is public, it is probably already here. This page explains how it gets in, how it is shown, and what you can change.",
  pathsTitle: "How an item gets listed",
  paths: [
    {
      tag: "MCP server",
      title: "Publish to the official MCP registry",
      steps: [
        "Add a server.json to your project (name, description, package or remote URL).",
        "Prove the namespace: log in with GitHub for io.github.<login>/…, or verify your domain (DNS or HTTP) for com.example/….",
        "Publish with the registry's mcp-publisher CLI.",
        "DuoM picks it up at the next sync, every 6 hours. No form to fill.",
      ],
      code: "mcp-publisher login github\nmcp-publisher publish",
      note: "Shown in the default list when it has a source repository, a description of 20+ characters, and no test-like name (test, demo, example, sample…). Others stay findable by search.",
    },
    {
      tag: "Agent skill",
      title: "Put a SKILL.md in a public GitHub repository",
      steps: [
        "Each skill is a folder with a SKILL.md whose front matter has a name and a description (20+ characters).",
        "License it openly: a LICENSE in the skill folder wins, then the SKILL.md license field, then the repository's LICENSE.",
        "Keep a skill under 150 files and 5 MB; template folders are skipped.",
        "Skills are imported from a hand-picked list of repositories today. Want yours in? Leave it below.",
      ],
      note: "Installs pin the exact commit DuoM checked and include your license file, so copies carry your notice.",
    },
  ],
  shownTitle: "How your item is shown",
  shown: [
    {
      title: "Icon",
      body: "First found wins: the registry's icons field → the GitHub avatar of a verified io.github account → your site's favicon → the repository owner's avatar → an initials tile. Images are copied to DuoM and shrunk, SVGs drawn as PNG. Template icons shared by 5+ makers are skipped.",
    },
    {
      title: "Risk signals",
      body: "Automated checks of registry metadata (MCP) or every file in the skill folder. They are prompts to read, not verdicts. Wrong one? Report it and we'll look.",
    },
    {
      title: "Popularity score (0–100)",
      body: "GitHub stars up to 45 + weekly npm/PyPI downloads up to 40 + freshness (updated within a year) up to 10 + verified domain 5. Every part is in the tooltip on each card. For skills, downloads are the skill's own install count from skills.sh.",
    },
    {
      title: "Translations",
      body: "Descriptions are machine-translated into Korean, Japanese and Chinese. When you change the original, it is shown untranslated until translated again.",
    },
  ],
  nowTitle: "What you can do today",
  now: [
    "Sign in with the GitHub account that published a server under io.github.<your login>/…: its page gets a Maker verified mark, and you can answer its risk signals there.",
    "Change your server's icon: sign in with GitHub, open a server under io.github.<your login>/… and upload (PNG, JPEG or WebP, 1 MB max).",
    "Fix wrong information at the source (server.json or SKILL.md). DuoM follows at the next sync.",
    "Report a wrong risk signal, or ask to have your item taken down, from the report page.",
  ],
  soonTitle: "Coming with maker accounts",
  soon: ["Verified badge for items under your own domain", "Screenshots and a longer page", "See install counts", "Add your skill repository yourself"],
  joinTitle: "Join the maker waitlist",
};

const ko: MakersContent = {
  lead: "목록에 오르려고 가입할 필요는 없어요. DuoM은 매일 공식 MCP 레지스트리와 오픈소스 스킬 저장소를 읽어 오기 때문에, 공개된 작품이라면 이미 여기 있을 가능성이 커요. 어떻게 올라오는지, 어떻게 보이는지, 무엇을 바꿀 수 있는지 정리했어요.",
  pathsTitle: "목록에 올라오는 방법",
  paths: [
    {
      tag: "MCP 서버",
      title: "공식 MCP 레지스트리에 게시하기",
      steps: [
        "프로젝트에 server.json을 추가해요 (이름, 설명, 패키지나 원격 URL).",
        "네임스페이스를 증명해요: io.github.<아이디>/…는 GitHub 로그인으로, com.example/…는 도메인(DNS 또는 HTTP) 확인으로.",
        "레지스트리의 mcp-publisher CLI로 게시해요.",
        "6시간마다 도는 다음 동기화 때 DuoM에 자동으로 올라와요. 따로 신청할 건 없어요.",
      ],
      code: "mcp-publisher login github\nmcp-publisher publish",
      note: "기본 목록에는 소스 저장소가 있고, 설명이 20자 이상이며, 테스트 같은 이름(test, demo, example, sample…)이 아닌 서버만 보여요. 나머지도 검색으로는 찾을 수 있어요.",
    },
    {
      tag: "에이전트 스킬",
      title: "공개 GitHub 저장소에 SKILL.md 두기",
      steps: [
        "스킬 하나는 SKILL.md가 든 폴더 하나예요. front matter에 name과 description(20자 이상)이 있어야 해요.",
        "오픈 라이선스가 필요해요: 스킬 폴더의 LICENSE가 우선이고, 다음은 SKILL.md의 license 필드, 그다음은 저장소의 LICENSE예요.",
        "스킬 하나는 파일 150개, 5MB 이하여야 하고, template 폴더는 건너뛰어요.",
        "지금은 직접 고른 저장소 목록에서 가져와요. 내 저장소를 넣고 싶으면 아래에 남겨 주세요.",
      ],
      note: "설치할 때는 DuoM이 검사한 그 커밋을 그대로 받고 라이선스 파일도 함께 넣어서, 복사본에도 저작권 고지가 따라가요.",
    },
  ],
  shownTitle: "내 항목이 보이는 방식",
  shown: [
    {
      title: "아이콘",
      body: "먼저 찾은 것을 써요: 레지스트리의 icons 필드 → 확인된 io.github 계정의 GitHub 아바타 → 내 사이트의 파비콘 → 저장소 주인의 아바타 → 이니셜 타일. 이미지는 DuoM에 복사해 줄여서 저장하고, SVG는 PNG로 그려요. 제작자 5명 이상이 같이 쓰는 템플릿 아이콘은 건너뛰어요.",
    },
    {
      title: "위험 신호",
      body: "MCP는 레지스트리 메타데이터를, 스킬은 폴더 안의 모든 파일을 자동으로 검사해요. 판정이 아니라 읽어 볼 곳을 알려 주는 표시예요. 틀린 신호가 있으면 신고해 주세요.",
    },
    {
      title: "인기 점수 (0–100)",
      body: "GitHub 별 최대 45 + 주간 npm/PyPI 다운로드 최대 40 + 최신성(1년 안에 업데이트) 최대 10 + 도메인 확인 5. 카드에 마우스를 올리면 항목별 점수가 보여요. 스킬은 다운로드 대신 skills.sh가 집계한 그 스킬의 설치 수를 써요.",
    },
    {
      title: "번역",
      body: "설명은 한국어, 일본어, 중국어로 기계 번역돼요. 원문을 바꾸면 다시 번역될 때까지 원문 그대로 보여요.",
    },
  ],
  nowTitle: "지금 할 수 있는 것",
  now: [
    "io.github.<내 아이디>/… 서버를 올린 GitHub 계정으로 로그인하세요. 서버 페이지에 '제작자 확인됨'이 붙고, 거기서 위험 신호에 답할 수 있어요.",
    "서버 아이콘 바꾸기: GitHub로 로그인한 뒤 io.github.<내 아이디>/… 서버 페이지에서 올리면 돼요 (PNG, JPEG, WebP, 1MB 이하).",
    "잘못된 정보는 원본(server.json이나 SKILL.md)에서 고치세요. 다음 동기화 때 DuoM에도 반영돼요.",
    "위험 신호가 틀렸거나 내 항목을 내리고 싶으면 신고 페이지에서 알려 주세요.",
  ],
  soonTitle: "제작자 계정과 함께 나올 것",
  soon: ["내 도메인으로 올린 항목에 인증 배지", "스크린샷과 더 긴 소개 페이지", "설치 수 확인", "스킬 저장소 직접 추가"],
  joinTitle: "제작자 대기 명단",
};

const ja: MakersContent = {
  lead: "掲載のための登録は不要です。DuoM は公式 MCP レジストリとオープンソースのスキルリポジトリを毎日読み込むので、公開している作品ならすでに載っている可能性が高いです。掲載の仕組み、表示のされ方、変更できることをまとめました。",
  pathsTitle: "掲載の仕組み",
  paths: [
    {
      tag: "MCP サーバー",
      title: "公式 MCP レジストリに公開する",
      steps: [
        "プロジェクトに server.json を追加します（名前、説明、パッケージまたはリモート URL）。",
        "名前空間を証明します: io.github.<ログイン名>/… は GitHub ログインで、com.example/… はドメイン確認（DNS または HTTP）で。",
        "レジストリの mcp-publisher CLI で公開します。",
        "翌日の同期で DuoM に自動で載ります。申請は不要です。",
      ],
      code: "mcp-publisher login github\nmcp-publisher publish",
      note: "既定の一覧に出るのは、ソースリポジトリがあり、説明が 20 文字以上で、テストのような名前（test、demo、example、sample…）でないサーバーです。それ以外も検索で見つかります。",
    },
    {
      tag: "エージェントスキル",
      title: "公開 GitHub リポジトリに SKILL.md を置く",
      steps: [
        "スキルは SKILL.md を含むフォルダーです。front matter に name と description（20 文字以上）が必要です。",
        "オープンライセンスが必要です: スキルフォルダーの LICENSE が優先、次に SKILL.md の license、次にリポジトリの LICENSE。",
        "1 スキルあたり 150 ファイル・5 MB まで。template フォルダーは対象外です。",
        "現在は選定したリポジトリから取り込んでいます。追加の希望は下のフォームからどうぞ。",
      ],
      note: "インストール時は DuoM が確認したコミットをそのまま取得し、ライセンスファイルも同梱するので、コピーにも著作権表示が残ります。",
    },
  ],
  shownTitle: "作品の表示のされ方",
  shown: [
    {
      title: "アイコン",
      body: "最初に見つかったものを使います: レジストリの icons → 確認済み io.github アカウントの GitHub アバター → サイトのファビコン → リポジトリ所有者のアバター → イニシャルのタイル。画像は DuoM に縮小して保存し、SVG は PNG に変換します。5 人以上の作者が共有するテンプレートアイコンは除外します。",
    },
    { title: "リスクシグナル", body: "MCP はレジストリのメタデータ、スキルはフォルダー内の全ファイルを自動で確認します。判定ではなく、読むべき箇所の目印です。誤りがあれば報告してください。" },
    { title: "人気スコア (0–100)", body: "GitHub スター 最大 45 + 週間 npm/PyPI ダウンロード 最大 40 + 鮮度（1 年以内の更新）最大 10 + ドメイン確認 5。各カードのツールチップに内訳が出ます。スキルはダウンロードの代わりに skills.sh が集計したそのスキルのインストール数を使います。" },
    { title: "翻訳", body: "説明は韓国語・日本語・中国語に機械翻訳されます。原文を変えると、再翻訳まで原文のまま表示されます。" },
  ],
  nowTitle: "今できること",
  now: [
    "io.github.<ログイン名>/… のサーバーを公開した GitHub アカウントでログインしてください。サーバーページに「メーカー確認済み」が付き、そこでリスクシグナルに回答できます。",
    "サーバーのアイコン変更: GitHub でログインし、io.github.<ログイン名>/… のサーバーページからアップロード（PNG・JPEG・WebP、1 MB まで）。",
    "誤った情報は元（server.json や SKILL.md）で直してください。次の同期で DuoM にも反映されます。",
    "リスクシグナルの誤りや掲載取り下げは、報告ページからお知らせください。",
  ],
  soonTitle: "メーカーアカウントで追加予定",
  soon: ["自分のドメインの作品に認証バッジ", "スクリーンショットと詳しい紹介ページ", "インストール数の確認", "スキルリポジトリを自分で追加"],
  joinTitle: "メーカー向けウェイトリスト",
};

const zh: MakersContent = {
  lead: "上架无需注册。DuoM 每天读取官方 MCP 注册表和开源技能仓库，只要你的作品是公开的，很可能已经在这里了。下面说明它如何上架、如何展示，以及你能修改什么。",
  pathsTitle: "如何上架",
  paths: [
    {
      tag: "MCP 服务器",
      title: "发布到官方 MCP 注册表",
      steps: [
        "在项目中添加 server.json（名称、描述、包或远程 URL）。",
        "证明命名空间：io.github.<用户名>/… 通过 GitHub 登录，com.example/… 通过域名验证（DNS 或 HTTP）。",
        "使用注册表的 mcp-publisher CLI 发布。",
        "DuoM 会在下一次每日同步时自动收录，无需申请。",
      ],
      code: "mcp-publisher login github\nmcp-publisher publish",
      note: "默认列表只显示有源码仓库、描述不少于 20 个字符、且名称不像测试（test、demo、example、sample…）的服务器。其余的仍可搜索到。",
    },
    {
      tag: "智能体技能",
      title: "在公开 GitHub 仓库中放置 SKILL.md",
      steps: [
        "每个技能是一个包含 SKILL.md 的文件夹，front matter 需有 name 和 description（不少于 20 个字符）。",
        "需要开源许可：技能文件夹的 LICENSE 优先，其次是 SKILL.md 的 license 字段，再次是仓库的 LICENSE。",
        "单个技能不超过 150 个文件、5 MB；template 文件夹会被跳过。",
        "目前从精选的仓库列表导入。想加入你的仓库，请在下方留言。",
      ],
      note: "安装时会获取 DuoM 检查过的那个提交，并附带许可文件，副本中也会保留你的版权声明。",
    },
  ],
  shownTitle: "你的作品如何展示",
  shown: [
    {
      title: "图标",
      body: "取第一个找到的：注册表的 icons 字段 → 已验证 io.github 账号的 GitHub 头像 → 网站 favicon → 仓库所有者头像 → 首字母图块。图片会复制到 DuoM 并缩小保存，SVG 转为 PNG。5 位以上作者共用的模板图标会被跳过。",
    },
    { title: "风险信号", body: "MCP 检查注册表元数据，技能检查文件夹内的所有文件，均为自动检查。它提示你该读哪里，而不是结论。如有误报请举报。" },
    { title: "热度分 (0–100)", body: "GitHub 星标最多 45 + 每周 npm/PyPI 下载最多 40 + 新鲜度（一年内更新）最多 10 + 域名验证 5。每张卡片的提示中都有明细。技能用 skills.sh 统计的该技能安装数代替下载量。" },
    { title: "翻译", body: "描述会机器翻译成韩语、日语和中文。修改原文后，在重新翻译前显示原文。" },
  ],
  nowTitle: "现在可以做的",
  now: [
    "用发布 io.github.<你的用户名>/… 服务器的 GitHub 账号登录：服务器页面会显示“创作者已确认”，你还可以在那里回应风险信号。",
    "更换服务器图标：用 GitHub 登录，打开 io.github.<你的用户名>/… 的服务器页面上传（PNG、JPEG、WebP，最大 1 MB）。",
    "错误信息请在源头（server.json 或 SKILL.md）修改，下次同步时 DuoM 会跟进。",
    "风险信号有误或想下架作品，请通过举报页面告诉我们。",
  ],
  soonTitle: "随创作者账号推出",
  soon: ["自有域名作品的认证徽章", "截图和更完整的介绍页", "查看安装数", "自行添加技能仓库"],
  joinTitle: "创作者候补名单",
};

export const MAKERS: Record<Locale, MakersContent> = { en, ko, ja, zh };
