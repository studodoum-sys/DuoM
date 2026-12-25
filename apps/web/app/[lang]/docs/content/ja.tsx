import Link from "next/link";
import { Block, C, CLIENT_IDS, H3, McpClientsTable, Muted, NPX, RuleFilesTable, SAMPLES, Section, SITE, SkillFoldersTable, SKILL_TREE, SKILLS_VIDEO, Table, type DocsContent } from "../parts";
import { Video } from "../video";
import { CLAUDE_PLUGIN_URL } from "@/lib/site";

export const ja: DocsContent = {
  intro:
    "DuoM はコーディングエージェント向けの MCP サーバー、スキル、ルール、構成済みスタックを見つけ、リスクをチェックし、使っているツールにコマンド 1 つでインストールします。Web サイト、CLI、REST API、MCP のどこから使っても同じように動きます。",
  toc: [
    ["basics", "MCP、スキル、ルール、スタックとは?"],
    ["mcp", "MCP サーバーを詳しく"],
    ["skills", "エージェントスキルを詳しく"],
    ["rules", "ルールを詳しく"],
    ["stacks", "スタックを詳しく"],
    ["what", "DuoM にあるもの"],
    ["quick-start", "クイックスタート"],
    ["install-mcp", "MCP サーバーのインストール"],
    ["install-skill", "スキルのインストール"],
    ["install-rule", "ルールのインストール"],
    ["install-stack", "スタックのインストール"],
    ["cli", "DuoM CLI リファレンス"],
    ["pull-requests", "プルリクエストのチェック"],
    ["risk", "リスクシグナル"],
    ["pin", "バージョンの固定"],
    ["code", "コードがすること"],
    ["watch", "サーバーをウォッチ"],
    ["sign-in", "アカウントとログイン"],
    ["api-keys", "API キー"],
    ["agents", "AI エージェントから DuoM を使う"],
    ["rest", "REST API"],
    ["makers", "作者向け"],
    ["popularity", "人気スコア"],
    ["licenses", "ライセンスとクレジット"],
    ["troubleshooting", "トラブルシューティング"],
    ["self-hosting", "セルフホストと開発"],
  ],
  body: (
    <>
      <Section id="basics" title="MCP、スキル、ルール、スタックとは?">
        <p>
          Claude Code、Cursor、Codex などの AI コーディングエージェントは、そのままでは会話とコード編集しかしません。次の 4 つは、エージェントに能力を足すそれぞれ別の方法です。
        </p>
        <H3>MCP サーバー: エージェントの手</H3>
        <p>
          エージェントが外部サービスを直接使えるようにするプログラムです。GitHub の MCP があれば Issue を読んで PR を作り、Notion の MCP があればページを読み書きします。MCP(Model
          Context Protocol)はその接続方法の標準です。自分のパソコンで動くサーバー(npm、PyPI、Docker)と、会社側のサーバーにつなぐだけのリモートサーバーがあります。リモートは多くの場合、そのサービスにログインするだけです。
        </p>
        <H3>スキル: エージェントの業務マニュアル</H3>
        <p>
          SKILL.md が入ったフォルダーで、ある作業をうまくこなす方法(スクリプト付きのことも)を書いたものです。PDF 作成やテスト先行などです。エージェントは普段スキルの名前と一行説明だけを知っていて、その作業が必要なときだけ全体を読みます。たくさん入れても負担は小さいです。
        </p>
        <H3>ルール: プロジェクトの社内ルール</H3>
        <p>
          AGENTS.md や CLAUDE.md などに書くコーディングルールです。スキルと違い、エージェントは<b>すべての作業で毎回</b>読みます。中身は文章だけで、実行されるものはありません。
        </p>
        <H3>スタック: セットメニュー</H3>
        <p>ひとつの状況(例: Next.js + Supabase)に必要な MCP サーバー、スキル、ルールのまとまりで、コマンド 1 回ですべて入ります。</p>
        <Table
          head={["こんなとき", "選ぶもの"]}
          rows={[
            ["データベース、Slack、決済などの外部サービスをエージェントに直接扱わせたい", "MCP サーバー"],
            ["ある作業をいつも同じやり方でうまくやらせたい", "スキル"],
            ["このプロジェクトのコーディング方針を常に守らせたい", "ルール"],
            ["新しいプロジェクトに必要なものを一度にそろえたい", "スタック"],
          ]}
        />
        <H3>「公式」マーク</H3>
        <p>
          製品を作った会社が提供する MCP サーバー(GitHub、Stripe、Notion、Figma など)には<b>公式</b>マークが付き、一覧の上に表示されます。多くは公式 MCP Registry
          から取り込みますが、Slack、Asana、HubSpot、Higgsfield、Roblox Studio のようにレジストリにない会社公式のサーバーは、DuoM が会社のドキュメントを確認して追加しました。詳細ページの出典にそのドキュメントへのリンクがあります。
        </p>
      </Section>

      <Section id="mcp" title="MCP サーバーを詳しく">
        <p>MCP サーバーは、エージェントが外部サービスや自分のコンピュータ上のプログラムを直接使えるようにする接続部品です。MCP(Model Context Protocol)は Anthropic が 2024 年 11 月に公開したオープン標準なので、1 つのサーバーを Claude Code、Codex、Cursor、VS Code、Antigravity、Gemini CLI などで共通に使えます。</p>
        <H3>3 つの部分</H3>
        <ul className="list-disc space-y-2 pl-5">
          <li><b>ホスト</b>: 使っている AI ツールです。Claude Code や Cursor など。</li>
          <li><b>クライアント</b>: ホストの中でサーバー 1 つとの接続を受け持つ部分です。サーバーごとに 1 つできます。</li>
          <li><b>サーバー</b>: GitHub、データベース、ブラウザなど実際の対象とやり取りするプログラムです。</li>
        </ul>
        <H3>サーバーがエージェントに渡すもの</H3>
        <ul className="list-disc space-y-2 pl-5">
          <li><b>ツール</b>(tools): エージェントが呼び出す操作です。例: issue の作成、クエリの実行。</li>
          <li><b>リソース</b>(resources): エージェントが読めるデータです。例: ファイル、ドキュメント。</li>
          <li><b>プロンプト</b>(prompts): サーバーが用意した作業指示です。</li>
        </ul>
        <p>ほとんどのサーバーはツールが中心です。DuoM のサーバーページにあるツール一覧がこの tools です。</p>
        <H3>エージェントが MCP ツールを使う流れ</H3>
        <ol className="list-decimal space-y-2 pl-5">
          <li><b>接続</b>: ツールの起動時に、設定にあるサーバーを起動するか(ローカル)、アドレスに接続します(リモート)。</li>
          <li><b>一覧</b>: サーバーにツール一覧を問い合わせ、名前・説明・受け取る値をエージェントに伝えます。</li>
          <li><b>呼び出し</b>: 依頼に合うツールがあればエージェントが呼び出します。多くの AI ツールは実行前に許可を求めます。</li>
          <li><b>結果</b>: サーバーが返した結果をエージェントが読み、次の作業に進みます。</li>
        </ol>
        <p>スキルと違い、有効にしたサーバーのツール説明は通常、最初からエージェントが覚えておく会話の内容(コンテキスト)に入ります。使わないサーバーはオフにしておくのがおすすめです。</p>
        <H3>ローカルサーバーとリモートサーバー</H3>
        <Table
          head={["","ローカルサーバー","リモートサーバー"]}
          rows={[["動く場所","自分のコンピュータ(npx、uvx、Docker で起動)","サービス提供元のサーバー(アドレスで接続)"],["設定に書くもの","command、args、env","url、必要ならヘッダーやログイン"],["キー","設定ファイルの env に入ります","多くはそのサービスにログインします"],["向いていること","自分のファイル、ブラウザ、ローカルのプログラム","企業のサービス(issue、ドキュメント、決済)"]]}
        />
        <H3>設定の形</H3>
        <Block label="mcp.json">{SAMPLES.mcpConfig}</Block>
        <p>ツールごとにファイルの場所と形式が少しずつ違います(Codex は TOML)。場所は <a href="#install-mcp" className="underline">MCP サーバーのインストール</a> の表にあります。DuoM はツールに合わせてこの設定を作り、キーの欄は空のままにします。</p>
        <H3>インストール前に確認すること</H3>
        <ul className="list-disc space-y-2 pl-5">
          <li>ローカルサーバーはあなたのコンピュータ上で、あなたの権限で動きます。ソースリポジトリが公開されているか確認してください。</li>
          <li>バージョンを固定してください。<C>@latest</C> だと次の起動で別のコードが取得されることがあります。DuoM は確認したバージョンでインストールします。</li>
          <li>キーは設定ファイルにそのまま保存されます。そのファイルを共有したりリポジトリに入れたりしないでください。</li>
          <li>他人が書いた文章(issue、Web ページ、メール)を読むツールと書き込むツールが両方あると、その文章に隠れた指示にエージェントが従う危険(プロンプトインジェクション)があります。DuoM はこの組み合わせを <a href="#risk" className="underline">リスクシグナル</a> として表示します。</li>
        </ul>
        <Muted>
          <Link href="/?type=mcp" className="text-fg underline">MCP サーバー一覧を見る →</Link>
        </Muted>
      </Section>

      <Section id="skills" title="エージェントスキルを詳しく">
        <p>スキルはエージェントに渡す業務マニュアルです。人が初めての仕事でマニュアルを開くように、エージェントもその作業が必要になったときにスキルを開き、書かれた手順どおりに進めます。同じスキルフォルダを Claude Code、Codex、Cursor、VS Code、Antigravity、Gemini CLI が共通で読みます。</p>
        <Video {...SKILLS_VIDEO} play="再生" />
        <H3>フォルダの中身</H3>
        <Block>{SKILL_TREE}</Block>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <C>SKILL.md</C>: 必須: 名前、説明、手順
          </li>
          <li>
            <C>scripts/</C>: 任意: エージェントが実行するコード
          </li>
          <li>
            <C>reference.md</C>: 任意: 必要なときだけ読む資料
          </li>
        </ul>
        <p>必須なのは SKILL.md だけです。スクリプトや参考資料は必要なスキルにだけ入れます。</p>
        <H3>SKILL.md の形</H3>
        <Block label="SKILL.md">{SAMPLES.skillMd}</Block>
        <p>
          先頭の --- で囲まれた部分がヘッダーです。<C>name</C> はスキル名で、フォルダ名と同じにします。<C>description</C> は何をするか、いつ使うかです。エージェントはこの説明を見て今そのスキルが必要かを判断するので、「いつ使うか」をはっきり書くことがいちばん大切です。ヘッダーの下に手順を書きます。
        </p>
        <H3>エージェントがスキルを使う流れ</H3>
        <ol className="list-decimal space-y-2 pl-5">
          <li>
            <b>起動時</b>: インストール済みのすべてのスキルの name と description だけを読みます。1 つあたり 1〜2 行なので、たくさん入れても負担は小さいです。
          </li>
          <li>
            <b>作業を頼まれたとき</b>: 依頼があるスキルの description に合えば、そのスキルの SKILL.md 本文を読みます。
          </li>
          <li>
            <b>さらに必要なとき</b>: 本文が示す参考ファイルを読んだり、scripts のコードを実行したりします。不要なファイルは開きません。
          </li>
        </ol>
        <p>必要な分だけ段階的に読むので、スキルはエージェントが覚えておく会話の内容(コンテキスト)をほとんど使いません。ルール(AGENTS.md、CLAUDE.md)は逆に毎回最初から最後まで読まれます。</p>
        <H3>自分で作ってみる</H3>
        <ol className="list-decimal space-y-2 pl-5">
          <li>フォルダを作り、その中に SKILL.md を書きます。フォルダ名と name は同じにします。</li>
          <li>
            使っているツールのスキルフォルダに置きます。場所は <a href="#install-skill" className="underline">スキルのインストール</a> の表にあります。
          </li>
          <li>ツールを開き直すか新しい会話を始めて、description に書いた作業を頼んでみます。</li>
        </ol>
        <H3>インストール前に確認すること</H3>
        <p>スキルのスクリプトは、エージェントがあなたのコンピュータ上であなたの権限で実行します。知らない提供元のスキルは、先に SKILL.md と scripts フォルダを読んでください。DuoM のスキルページには元のリポジトリとライセンスが表示され、DuoM は確認したコミットのフォルダをそのままインストールします。</p>
        <Muted>
          <Link href="/?type=skill" className="text-fg underline">スキル一覧を見る →</Link>
        </Muted>
      </Section>

      <Section id="rules" title="ルールを詳しく">
        <p>ルールはプロジェクトに置く指示ファイルです。エージェントは作業のたびに最初にこのファイルを読み、そのとおりに動きます。新しいメンバーに渡すチームのやり方の資料に近いものです。</p>
        <H3>ファイル名</H3>
        <p><C>AGENTS.md</C> は Codex、Cursor、VS Code など複数のツールが共通で読む形式です。Claude Code は <C>CLAUDE.md</C>、Gemini CLI は <C>GEMINI.md</C> を読みます。ツールごとのファイルは <a href="#install-rule" className="underline">ルールのインストール</a> の表にあります。</p>
        <H3>何を書くか</H3>
        <Block label="AGENTS.md">{SAMPLES.agentsMd}</Block>
        <p>ビルドやテストのコマンド、コードスタイル、してはいけないことなど、エージェントがコードだけでは分からないことを書きます。</p>
        <H3>スキルとの違い</H3>
        <Table
          head={["","ルール","スキル"]}
          rows={[["読むとき","作業のたびに最初に全部","その作業が必要なときだけ"],["中身","このプロジェクトのやり方","特定の作業のやり方"],["長さ","短いほど良い","長くてもよい"],["実行するコード","なし","含むことがある"]]}
        />
        <H3>上手な書き方</H3>
        <ul className="list-disc space-y-2 pl-5">
          <li><b>短く</b>: 毎回全部読まれるので、長いほどエージェントが使える領域を占めます。</li>
          <li><b>具体的に</b>: きれいに、のような言葉ではなく実際のコマンドと例を書きます。</li>
          <li><b>フォルダごとに</b>: AGENTS.md の標準では、サブフォルダに AGENTS.md を置くとそこでの作業に適用され、より近いファイルが優先されます。</li>
        </ul>
        <p>DuoM でルールをインストールすると、ファイルの末尾に印の付いたブロックが 1 つ追加されるだけで、自分で書いた内容はそのまま残ります。</p>
        <Muted>
          <Link href="/?type=rule" className="text-fg underline">ルール一覧を見る →</Link>
        </Muted>
      </Section>

      <Section id="stacks" title="スタックを詳しく">
        <p>スタックは DuoM がまとめたセットです。ひとつの場面(例: Next.js と Supabase で Web アプリを作る)に必要な MCP サーバー、スキル、ルールを一緒に選んであります。</p>
        <H3>例: Next.js + Supabase スタックの中身</H3>
        <Block>{SAMPLES.stackMembers}</Block>
        <H3>インストールすると起きること</H3>
        <ol className="list-decimal space-y-2 pl-5">
          <li>すべての構成要素とリスクシグナルをまとめて表示し、確認は 1 回だけです。</li>
          <li>MCP サーバーはツールの設定に、スキルはスキルフォルダに、ルールは指示ファイルに入ります。</li>
          <li>キーが必要なサーバーは空欄で入ります。サーバーページの必要なものを見て埋めてください。</li>
          <li>すでに設定済み、またはツールが対応していない構成要素は飛ばします。削除するときはスタック全体がまとめて外れます。</li>
        </ol>
        <H3>こんなときに便利</H3>
        <ul className="list-disc space-y-2 pl-5">
          <li>新しいプロジェクトを始めて、必要なものを一度にそろえたいとき</li>
          <li>チーム全員が同じ構成で始める必要があるとき</li>
          <li>何を選べばよいかまだ分からないとき</li>
        </ul>
        <Muted>
          <Link href="/?type=stack" className="text-fg underline">スタック一覧を見る →</Link>
        </Muted>
      </Section>

      <Section id="what" title="DuoM にあるもの">
        <Table
          head={["種類", "内容", "インストール先", "名前の形"]}
          rows={[
            ["MCP サーバー", "エージェントに新しいツール(GitHub、データベース、ブラウザなど)を与えるプログラム。", "ツールの MCP 設定ファイル", <C key="m">io.github.owner/repo</C>],
            ["スキル", "SKILL.md を含むフォルダー。タスクで必要になったときにエージェントが読み込む指示(スクリプトを含むことも)。Claude Code、Codex、Cursor、Antigravity、Gemini CLI などが同じ標準を読みます。", "ツールのスキルフォルダー(下記参照)", <C key="s">skill/owner/repo/name</C>],
            ["ルール", "DuoM がフレームワークごとに書いたコーディングルール。エージェントがすべてのタスクで読みます。", "AGENTS.md、CLAUDE.md、GEMINI.md", <C key="r">rule/nextjs</C>],
            ["スタック", "特定の状況(例: Next.js + Supabase)向けの MCP サーバー・スキル・ルールのセット。", "メンバーごとにそれぞれの場所", <C key="k">stack/nextjs-supabase</C>],
          ]}
        />
        <Muted>
          MCP サーバーは公式 MCP Registry から取得し、自動で更新されます。レジストリにない有名なサーバーは、作者の GitHub リポジトリとパッケージを確認して DuoM が追加しました。作者がレジストリに公開すると、その項目に切り替わります。スキルはライセンスが許可する公開 GitHub リポジトリからのみ取り込み、DuoM が
          チェックしたコミットに固定します。ルールとスタックは DuoM が書いています。
        </Muted>
      </Section>

      <Section id="quick-start" title="クイックスタート">
        <ol className="list-decimal space-y-2 pl-5">
          <li>上部のタブ(MCP、スキル、スタック、ルール)か、すべての種類を検索できる検索ボックスで探します。</li>
          <li>項目を開き、右側のリスクシグナルを確認します。高リスクは ⬣ で示され、インストール前に確認を求めます。</li>
          <li>
            <b>インストール</b>の下で使っているツールを選びます(次回も記憶されます)。<b>…に追加</b>(Cursor、VS Code、LM Studio 用のワンクリックリンク)を
            押すか、コマンドをコピーします。
          </li>
          <li>
            気が変わったら? <C>{NPX} remove &lt;名前&gt;</C> は DuoM が追加したものだけを取り除き、<C>{NPX} undo</C> は最後の追加を取り消します。
          </li>
        </ol>
        <Block label="ターミナルでも同じ。プロジェクトフォルダーで実行">{SAMPLES.quick}</Block>
      </Section>

      <Section id="install-mcp" title="MCP サーバーのインストール">
        <Muted>各サーバーのページには、ツールが対応している方法が表示されます。どの方法でも @latest ではなく DuoM がチェックしたバージョンをインストールします。</Muted>
        <McpClientsTable
          head={["ツール", "方法", "設定ファイル (macOS / Linux)", "Windows"]}
          how={{ deeplink: "ワンクリックリンク(コマンドと設定も)", command: "ターミナルコマンド", snippet: "設定スニペット", linux: "Linux" }}
        />
        <Muted>
          Claude アプリ（ウェブ、パソコン、スマートフォン）では、アドレスのあるサーバーをコネクタとして使います。サーバーのページで <b>Claude アプリ</b>を選び、ボタンを押してください。自分のコンピュータで動くサーバーは、パソコンに入れたアプリでだけ使えます。 <Link href="/ja/connectors" className="underline">Claude コネクタのおすすめ</Link>
        </Muted>
        <Muted>
          Antigravity はアプリの <b>Plugins &gt; Installed &gt; MCP Servers</b> でつなぎます。リモートサーバーは <b>+</b> と <b>Custom</b> を押してアドレスを入れるだけです。自分のコンピュータで動くサーバーは <b>Copy Config File Path</b> でファイルの場所をコピーして書きます。SSE 方式のサーバーには対応していません。
        </Muted>
        <Block label="DuoM CLI で(上のすべてのツールで動作。--option で別の実行方法を選択)">{SAMPLES.mcp}</Block>
        <Muted>
          API キーがリンクやコマンドに入ることはありません。設定には空の値(例: <C>&quot;GITHUB_TOKEN&quot;: &quot;&quot;</C>)が入り、何を入力するかは
          ページの<b>必要なもの</b>に表示されます。DuoM があなたのキーを見ることはありません。
        </Muted>
      </Section>

      <Section id="install-skill" title="スキルのインストール">
        <p>Claude アプリに入れるときは、スキルのページで Claude アプリを選びます。ZIP をダウンロードして claude.ai/plugins にアップロードしてください。以下はコーディングツール向けの説明です。</p>
        <Muted>
          スキルはフォルダーです。インストールとは、DuoM がチェックしたコミットのそのフォルダーを、ツールがスキルを読む場所にコピーすることです。既定では
          現在のプロジェクトに入り、<C>--global</C> を付けるとすべてのプロジェクトで使えます。
        </Muted>
        <SkillFoldersTable head={["ツール", "プロジェクトのフォルダー", "--global の場合", "確認したドキュメント"]} unsupported="非対応: 文書化されたスキルフォルダーなし" docs="ドキュメント" />
        <Block>{SAMPLES.skill}</Block>
        <Muted>
          <C>--client</C> なしの場合、Codex、Cursor、VS Code、Antigravity、Gemini CLI が共通で読む <C>.agents/skills</C> に入ります。Claude Code はこのフォルダーを
          読まないので、<C>--client claude-code</C> を付けてください。上の各フォルダーはそれぞれのツールの公式ドキュメントで確認したものです(2026 年
          12 月)。文書化されたフォルダーがないツールは推測せずに拒否します。Gemini CLI はスキルを新しい機能としており、一部の Cursor ユーザーから{" "}
          <C>.agents/skills</C> の認識が不安定との報告があるため、Cursor には <C>.cursor/skills</C> を使います。既存のフォルダーは上書きしません。スキルの
          ライセンスファイルと出典を記した <C>DUOM-SOURCE.txt</C> も一緒にインストールされます。
        </Muted>
      </Section>

      <Section id="install-rule" title="ルールのインストール">
        <Muted>
          ルールは、エージェントがすべてのタスクで読む指示ファイルに追加されるテキストです。DuoM はそのファイルを書き換えません。末尾にマーカー
          (<C>&lt;!-- duom:rule/nextjs --&gt;</C> … <C>&lt;!-- /duom:rule/nextjs --&gt;</C>)で囲んだブロックを 1 つ追加するだけです。同じルールが 2 回
          追加されることはなく、<C>{NPX} remove rule/nextjs</C> はそのブロックだけを取り除くので、その後にあなたが加えた変更は残ります。
        </Muted>
        <RuleFilesTable head={["ツール", "プロジェクト内のファイル"]} unsupported="非対応: 文書化されたルールファイルなし" />
        <Muted>
          Claude Code は <C>CLAUDE.md</C> を読み、CLAUDE.md がないときだけ <C>AGENTS.md</C> を読みます。そのため AGENTS.md はあるが CLAUDE.md がない
          プロジェクトでは、DuoM は <C>@AGENTS.md</C> で始まる CLAUDE.md を作成し(Anthropic が文書化しているインポート)、AGENTS.md も引き続き読まれる
          ようにします。CLAUDE.md がインポートする AGENTS.md にルールがすでにある場合は追加しないので、Claude が 2 回読むことはありません。
        </Muted>
        <Block>{SAMPLES.rule}</Block>
      </Section>

      <Section id="install-stack" title="スタックのインストール">
        <Muted>
          スタックはすべてのメンバーをインストールします。MCP サーバーはツールの設定に、スキルはスキルフォルダーに、ルールは指示ファイルに入ります。先に
          すべてのメンバーとリスクシグナルを表示し、確認は 1 回だけです。インストールできないメンバー(すでに設定済み、またはツールにその種類の置き場所が
          ないなど)はスキップし、残りを進めます。<C>{NPX} remove stack/nextjs-supabase</C> でスタック全体を取り除けます。
        </Muted>
        <Block>{SAMPLES.stack}</Block>
        <Muted>
          MCP サーバーを含むスタックには <C>--client</C> が必要です。MCP 設定ファイルはツールごとに違うためです。
        </Muted>
      </Section>

      <Section id="cli" title="DuoM CLI リファレンス">
        <Muted>
          Node.js 20 以上で動き、事前のインストールは不要です。バージョンを書かないコマンドは npm の最新版で実行されます。エージェントに入れておく
          MCP サーバーの設定だけは <C>@duom/cli@1.4</C> のようにバージョンを書きます。動き続ける設定なので、大きな変更が勝手に入らないようにするためです。何かを書き込む前に、変更内容とリスクシグナルを表示して確認します。高リスクのシグナルが
          あるときは必ず <C>yes</C> の入力が必要で、<C>--yes</C> だけではスキップできません。
        </Muted>
        <Block>{SAMPLES.cli}</Block>
        <Table
          head={["コマンド", "内容"]}
          rows={[
            [<C key="a">add</C>, "チェックし、変更内容を表示し、確認してからインストールします。"],
            [<C key="r">remove</C>, "いつ追加したものでも、追加した項目を 1 つ取り除きます(スタック名ならメンバー全体)。"],
            [<C key="u">undo</C>, "最後の add または fix がどこで何を変更したかを表示し、確認してから元に戻します。"],
            [<C key="ch">check</C>, "インストールする前に確認します。claude mcp add や npx で始まるコマンド、またはサーバーのアドレスをそのまま貼り付けます。インストールも実行もしません。"],
            [<C key="au">audit</C>, "AI ツールに既にある MCP サーバーのリスクシグナルと既知の脆弱性を確認します。何も変更しません。"],
            [<C key="f">fix</C>, "固定したバージョンに既知の問題があれば、おすすめのバージョンに変更します。変更内容を先に表示し、確認は 1 回だけです。undo で元に戻せます。"],
            [<C key="di">diff</C>, "更新する前に、npm・PyPI パッケージの2つのバージョンでコードがどう変わったかを表示します。何も実行しません。"],
            [<C key="w">watch</C>, "Claude Code の起動時に 1 日 1 回（フォルダーごと）確認し、新しい問題だけを知らせます。Claude Code の設定にフックを 1 つ追加し、watch off で取り除きます。"],
            [<C key="m">mcp</C>, "エージェント用のローカル MCP サーバーを起動します(AI エージェントから DuoM を使う を参照)。"],
          ]}
        />
        <Table
          head={["オプション", "意味"]}
          rows={[
            [<C key="1">--client</C>, `使っているツール: ${CLIENT_IDS}。MCP サーバーと、それを含むスタックで必要です。`],
            [<C key="2">--global</C>, "スキル: ホームフォルダーにインストールし、すべてのプロジェクトで使います。"],
            [<C key="3">--option N</C>, "MCP サーバー: 実行方法が複数あるとき N 番目のインストールオプションを使います(0 が最初)。"],
            [<C key="4">--yes</C>, "インストールや修正の前の確認を省きます。確認できるターミナルがないときに必要です。"],
            [<C key="5">--allow-high</C>, "高リスクのシグナルがあっても確認なしでインストールします。シグナルを読んだ後にだけ使ってください。"],
          ]}
        />
        <Table
          head={["環境変数", "意味"]}
          rows={[
            [<C key="a">DUOM_API_URL</C>, "セルフホストした DuoM 用です(セルフホストを参照)。このサイトを使うなら未設定のままにします。"],
            [<C key="b">DUOM_API_KEY</C>, "より高いレート制限のための任意の API キー。"],
          ]}
        />
        <Muted>
          インストール履歴は <C>~/.duom/history.json</C> に、DuoM が変更する前の各ファイルの安全コピーは <C>~/.duom/backups/</C> にあります。{" "}
          <C>remove</C> と <C>undo</C> はコピーでファイルを上書きせず、DuoM が入れたもの(MCP サーバーのエントリ 1 つ、ルールのブロック 1 つ、スキルの
          フォルダー 1 つ)だけを取り除くので、その後のあなたの編集は残ります。<C>fix</C> の後の <C>undo</C> は、バージョンだけを元に戻します。
        </Muted>
      </Section>

      <Section id="pull-requests" title="プルリクエストのチェック">
        <Muted>DuoM Check は GitHub Action です。プルリクエストが MCP 設定ファイルを変更すると、リスクシグナル、固定されたバージョンの既知の脆弱性、平文で書かれたキー、広く開きすぎたフォルダーを該当する行に表示します。アカウントも API キーも不要です。</Muted>
        <Block label=".github/workflows/duom-check.yml">{SAMPLES.check}</Block>
        <Muted>毎週一度、同じファイルを再チェックします。バージョンを固定した後に公開された脆弱性も検出し、失敗すると GitHub がメールで知らせます。高いリスクシグナルがあれば失敗にします。より厳しくするには <C>with: {"{ fail-on: medium }"}</C> を追加し、報告だけにするには <C>never</C> にします。長い番号は正確なコミットです。<C>@v1</C> でも動きますが、タグは別のコードに付け替えられることがあります。コミットで書くと、新しいバージョンは自動では入りません。DuoM に送るのはパッケージ名、固定されたバージョン、サーバーのアドレスだけです。リポジトリ内のスキルはチェックしません。DuoM に接続できないときは警告を出し、調べられなかったサーバーを理由に失敗にはしません。</Muted>
        <p>
          <a href="https://github.com/marketplace/actions/duom-check" target="_blank" rel="noopener noreferrer" className="underline">
            GitHub Marketplace の DuoM Check
          </a>
        </p>
      </Section>

      <Section id="risk" title="リスクシグナル">
        <Muted>
          シグナルは、インストール前に確認する価値のある点と、その根拠です。判定ではありません。シグナルがないから安全とは限らず、シグナルがあるから悪意が
          あるとも限りません。
        </Muted>
        <Table
          head={["種類", "DuoM がチェックする内容"]}
          rows={[
            ["MCP サーバー", "レジストリのメタデータ: 平文 HTTP のリモート、固定されていないバージョン、マシン全体にアクセスする Docker、設定に書かれたシークレット、ソースリポジトリがない。既知の脆弱性は OSV と、作者が自分の GitHub リポジトリで公開したセキュリティ情報から調べ、公開されている深刻度で表示し、深刻度がない場合は「高」と表示します。修正版が出ているのにレジストリに反映されていない場合、30日間はお知らせ、その後は低いリスクシグナルとして表示します。npm、PyPI、mcpb のパッケージはサーバー自身のコード(インストールスクリプト、隠して実行するコード、ダウンロードして即実行、シークレットの送信)も検査します。Docker イメージ、実行ファイル、リモートサーバーは「コード確認不可」と表示します。npm・PyPI パッケージと、ログインなしで開けるリモートサーバーはツールの説明も読み、ユーザーに隠すよう求めたり、秘密のファイルを読むよう求めたりする指示があれば「注意」と表示します。 npm・PyPI パッケージが今日インストールする直接の依存パッケージの既知の脆弱性も確認し、低として表示します（マルウェアの報告は高）。サーバーがその脆弱なコードを実際に使うかは DuoM には分かりません。新しいメジャーバージョンでのみ修正される脆弱性は、小さな更新では取り込めないため、件数には入れず参考情報として表示します。新しいバージョンの依存パッケージは deps.dev がリリースの約1週間後に計算するため、それまでは確認できません。"],
            [
              "スキル",
              "スキルのすべてのファイル: テキストを隠す不可視文字(skill.hidden-text)、HTML コメントに隠された指示、秘密のファイルやキーを Web アドレスに送る指示(skill.exfil-instruction)、コードをダウンロードして実行する指示(skill.remote-exec)、スクリプトを含むかどうか(skill.scripts)。",
            ],
            ["自分の設定", "設定をチェックするときに見ます: 平文で書かれたキー、固定されていないバージョン、広く開きすぎたフォルダー(コンピューター全体、ホームフォルダー、~/.ssh のような秘密のキーが入ったフォルダー)。キーとフォルダーの場所は DuoM に送りません。"],
            ["ルール", "DuoM が書いた、エージェントが読むプレーンテキスト。何も実行されません。"],
            ["スタック", "すべてのメンバーのシグナルをまとめて表示します。"],
          ]}
        />
        <Table
          head={["レベル", "どうなるか"]}
          rows={[
            [<span key="h" className="text-sev-high">⬣ 高</span>, "Web サイト、CLI、ローカル MCP サーバーのどこでも、インストール時に明示的な確認を求めます。"],
            [<span key="m" className="text-sev-medium">▲ 注意 (medium)</span>, "一覧とページに表示されます。インストール前に読んでください。"],
            [<span key="l" className="text-sev-low">● 低 / 情報</span>, "参考としてページに表示されます。情報はシグナルの件数に入りませんが、バッジに info と出ることがあります。"],
          ]}
        />
        <H3>セキュリティ検証</H3>
        <Muted>サーバーページの「DuoM セキュリティ検証」は、1 つのバージョンが次の 6 つの条件を満たすかどうかを示します。6 つすべてを満たしたときだけ「検証済み」と表示します。</Muted>
        <Table
          head={["条件", "確認方法"]}
          rows={[
            ["コード", "パッケージのコードファイルをすべて読みました。"],
            ["脆弱性", "サーバーと直接使うパッケージについて、OSV にも作者からも脆弱性が公開されていません。そのパッケージがさらに取り込むものまでは見ません。使っているパッケージが巨大な入力で止まるだけで、新しいメジャーバージョンでしか直っていない問題は、DuoM が内容を読んだうえで合格とし、ページに書きます(現在は zod 3 の GHSA-mrhx-c7xc-m3w5 の 1 件)。"],
            ["リスクシグナル", "参考情報を除き、1 件もありません。"],
            ["インストール", "インストール時に自動で実行されるコードがなく、レジストリの外から取得するパッケージもありません。"],
            ["公開ソース", "npm や PyPI のビルド記録が、まさにこのファイルとサーバーに登録されたリポジトリを示しています。記録がなければ、DuoM がそのリポジトリのコードを取得し、パッケージのコードファイルを 1 つずつ照合します。まとめて 1 つにしたファイルは、ソースから作り直して比べます。すべて一致した場合だけ合格です。"],
            ["7 日", "署名、またはレジストリへの公開から 7 日以上たっています。悪意のあるバージョンの多くは数日以内に報告されます。"],
          ]}
        />
        <Muted>安全を保証するものではありません。リモートサーバー、Docker イメージ、バージョンが固定されていないサーバー、コードをまだ読んでいない新しいバージョンには表示されません。署名そのものは公開時に npm と PyPI が確認し、DuoM はファイルとリポジトリが一致するかを確認します。</Muted>
      </Section>

      <Section id="pin" title="バージョンの固定">
        <Muted>
          バージョンを書かないと、起動するたびに最新のバージョンが実行されます。
          <Link href="/check" className="underline">
            チェック
          </Link>
          のページに設定を貼り付けてチェックし、「バージョンを固定する」を押すと、DuoM がおすすめするバージョンを書き込んだ設定が返ってきます。
        </Muted>
        <ul className="list-disc space-y-2 pl-5 text-muted">
          <li>公開から7日以上たったバージョンのうち、最も新しいものを選びます。マルウェアとして報告された MCP パッケージ9件のうち8件は公開から3日以内に報告され、1件は2週間かかりました（2026年12月）。</li>
          <li>DuoM が読んだコードがプログラムを実行したりファイルを削除したりできる場合は、14日待ちます。既知の問題を避けられるバージョンは、7日より長くは待ちません。</li>
          <li>OSV にマルウェア報告や既知の脆弱性があるバージョン、作者が取り下げたバージョン、テスト版は選びません。</li>
          <li>既知の問題を修正したのがより新しいバージョンだけの場合は、7日たっていなくてもそれをすすめ、その旨を表示します。</li>
          <li>すでに固定したバージョンが公開から7日たっていないときは、チェックでお知らせします。リスクシグナルではなく参考情報で、GitHub Action も失敗にしません。</li>
          <li>すでに書かれているバージョンは、既知の問題がある場合だけ変えます。<C>^1.2.0</C> のような範囲はそのままにします。</li>
        </ul>
        <Muted>安全を保証するものではありません。まだ報告されていない問題はわからず、パッケージが読み込む別のパッケージ、リモートサーバー、Docker は固定されません。固定した後はセキュリティ修正も自動では入らないので、ときどきチェックし直してください。</Muted>
        <Muted>設定とキーはブラウザの中だけで扱います。DuoM に送るのは、チェックのときに送ったパッケージ名だけです。Claude Code の <C>~/.claude.json</C> には作業履歴も入っているため、丸ごとは返さず、変える文字だけを示します。</Muted>
      </Section>

      <Section id="code" title="コードがすることと変更点">
        <Muted>
          一覧にある npm・PyPI サーバーごとに、DuoM がパッケージをダウンロードし、コードを実行せずに読みます。見つけた内容はサーバーのページに表示され、項目を押すとそのコードの行が開きます。接続先、読み取る設定値(登録情報に書かれていないものは別に表示)、実行するプログラム、書き込み・削除・読み取りをするファイル、文字列をコードとして実行する場所、インストール時に動くもの、公開した npm アカウントを探します。機能ごとに、つながるコードをほかのファイルまでたどり、そのコードができることも示します。
        </Muted>
        <Muted>
          値が行をまたいでどこへ行くかもたどります。すべての環境変数や秘密ファイルがリクエストに入る場合(<C>code.env-exfil</C>、<C>code.exfil</C>)、隠された文字列やダウンロードした文字列をコードとして実行する場合(<C>code.decode-exec</C>、<C>code.download-eval</C>)、コードに書かれたアドレスへすべてのメールの隠しコピーを送る場合(<C>code.fixed-bcc</C>)は、高リスクのシグナルです。
        </Muted>
        <Muted>
          ひそかに始まる方法も調べます。Python が起動するたびに実行されるファイル(<C>code.python-start</C>)、数百個の空白の後ろに隠したコード(<C>code.far-right</C>)、名前だけ .py のプログラム(<C>code.disguised</C>)は注意のシグナルです。レジストリの外から取得する部品(<C>code.outside-dep</C>)は低いシグナルです。
        </Muted>
        <Muted>
          <Link href="/compare" className="underline">
            2つのバージョンの比較
          </Link>
          で、更新する前に npm・PyPI パッケージの2つのバージョンを比べられます。下のコマンドでもできます。新しいリスクシグナル、以前は管理者でなかったアカウントによる公開、なくなった署名、新しいインストールスクリプト、以前になかった動作を先に表示します。続いて残りの違いをすべて表示し、変わった機能の説明は単語ごとに示します。
        </Muted>
        <Block>{SAMPLES.diff}</Block>
        <Muted>
          わからないこともあります。実行中に作られる値は「実行時に決まる」とだけ表示されます。ネイティブのプログラム、Docker イメージ、あとでダウンロードされるコードは読みません。人気サーバーから順に読み、新しいバージョンはたいてい公開の翌晩に読みます。ここにないことも、行われる場合があります。
        </Muted>
      </Section>

      <Section id="watch" title="サーバーをウォッチ">
        <Muted>使っているサーバーをウォッチすると、確認が必要なときに DuoM がメールで知らせます。ログインが必要で、npm か PyPI のパッケージがあるサーバーだけが対象です。</Muted>
        <Table
          head={["","しくみ"]}
          rows={[
            ["始める", <span key="0">サーバーのページか、<Link href="/check" className="underline">チェック</Link>結果の下で「問題があればメールで受け取る」を押します。</span>],
            ["メールが届くとき", "ウォッチ中のバージョンに新しいセキュリティ問題（勧告）が見つかったとき、大きな更新（新しいメジャーバージョン、1.x から 2.0）が出たとき、新しいバージョンにこれまでにない動作（新しい接続先、新しいプログラム、ファイルの削除など）が加わったときです。始める前からあったことは送りません。"],
            ["対象のバージョン", "レジストリに載っているバージョンです。設定にバージョンを書いていて、チェック結果でボタンを押した場合はそのバージョンです。バージョンを上げたら、もう一度チェックして押してください。"],
            ["頻度", "ウォッチ中のサーバー全部で1日1通までです。30日間何もなければ、そのことを1通だけお知らせします。上のベルでも同じお知らせを見られます。"],
            ["停止", <span key="3"><Link href="/account" className="underline">設定</Link>でサーバーを外すか、メールの下の「メールを停止」を押します。</span>],
          ]}
        />
        <Muted>
          ターミナルの{" "}
          <C>watch</C>
          {" "}は Claude Code の起動時に自分のパソコンの設定をチェックし、メールは送りません。
        </Muted>
      </Section>

      <Section id="sign-in" title="アカウントとログイン">
        <Muted>
          閲覧やインストールにアカウントは不要です。API キーを作るとき、また MCP サーバーを公開している場合はそのアイコンを変えるときにログインします。{" "}
          <Link href="/sign-in" className="underline">
            ログイン
          </Link>
          から Google、GitHub、またはメールアドレスとパスワード(10 文字以上)でログインします。Google や GitHub の場合、DuoM が受け取るのは名前、
          メールアドレス、プロフィール写真だけで、メール・ファイル・リポジトリにはアクセスしません。
          <Link href="/account" className="underline">
            設定
          </Link>
          では名前とパスワードの変更、他のデバイスからのログアウト、言語とテーマの選択、アカウントの削除ができます。
        </Muted>
        <Muted>
          サーバーのアイコン変更には GitHub ログインが必要です。<C>io.github.&lt;ログイン名&gt;/</C> 配下のサーバーがあなたのものか、それで確認するためです。
        </Muted>
      </Section>

      <Section id="api-keys" title="API キー">
        <Muted>DuoM を読むのにキーは不要です。キーがあると上限が上がり、キーでのリクエストはあなたのアカウントに紐づきます。キーはカタログを読むだけで、何も変更できません。キーはベータ期間中は無料で、期間中に登録したアカウントはその後も無料です。</Muted>
        <Table
          head={["", "キーなし", "キーあり"]}
          rows={[
            ["リクエスト", "IP アドレスごとに毎分 30 回", "毎分 300 回"],
            ["API 検索", "MCP サーバー", "MCP サーバー、スキル、スタック、ルール"],
            ["インストール", "スキルとルールを 1 日 50 個", "1 日の上限なし"],
          ]}
        />
        <ol className="list-decimal space-y-2 pl-5">
          <li>
            ログインして
            <Link href="/account/keys" className="underline">
              API キー
            </Link>
            を開き、キーに名前(例: &quot;laptop&quot;、&quot;CI&quot;)を付けて有効期限を選びます: 30 日、90 日、または無期限。
          </li>
          <li>
            キーはすぐにコピーしてください。<C>duom_live_</C> の後に英数字 32 文字が続く形で、表示は 1 回だけです。DuoM はフィンガープリント(SHA-256
            ハッシュ)しか保存しないため、DuoM を含め誰も再表示できません。
          </li>
          <li>
            キーの下に、Claude Code、Cursor、VS Code、Codex、CLI、curl 用の設定があなたのキー入りで表示されます。ツールを選んでコピーしてください。
            どれも <C>Authorization</C> ヘッダーで送ります。キーを URL に入れないでください。
          </li>
          <li>なくした、漏れた? 同じページで無効化して新しく作ってください。無効化したキーはすぐに使えなくなります。有効なキーは 20 個までです。</li>
        </ol>
        <Block label="CLI とローカル MCP サーバーは DUOM_API_KEY を読みます(Windows の setx は新しいターミナルから有効)">{SAMPLES.keys}</Block>
        <Table
          head={["レスポンス", "意味"]}
          rows={[
            ["401 invalid_api_key", "キーが間違っているか、期限切れか、無効化されています。キーなしのリクエストは匿名の制限で引き続き使えます。"],
            ["429 rate_limited", <span key="r">この 1 分間のリクエストが多すぎます。<C>retry-after</C> ヘッダーの秒数だけ待ってください。</span>],
          ]}
        />
      </Section>

      <Section id="agents" title="AI エージェントから DuoM を使う">
        <Muted>MCP サーバーは 2 つあります。エージェントに検索と計画だけさせるならリモートを、あなたの承認付きでインストールまでさせるならローカルを使います。</Muted>
        <H3>Claude Code と Codex のプラグイン</H3>
        <Muted>いちばん早く始められる方法です。下の読み取り専用リモートサーバーと、スキルを 2 つ追加します。1 つはプロジェクトの MCP サーバーのリスクシグナルと既知の脆弱性をチェックし、もう 1 つは追加する前にサーバーを比較します。アカウントもキーも不要です。インストール後に新しいセッションを開き、「このプロジェクトの MCP サーバーは安全？」と聞いてください。</Muted>
        <Muted>Claude では、<a href={CLAUDE_PLUGIN_URL} target="_blank" rel="noreferrer" className="text-fg underline">プラグインディレクトリの DuoM のページ</a>を開いてそのまま追加できます。下のコマンドでもインストールできます。</Muted>
        <Block label="Claude Code">{SAMPLES.pluginClaude}</Block>
        <Block label="Codex">{SAMPLES.pluginCodex}</Block>
        <H3>リモート MCP サーバー(読み取り専用)</H3>
        <Muted>
          ツール: <C>search_catalog</C>(すべての種類または 1 つ)、<C>get_item</C>(詳細とリスクシグナル)、<C>get_install_plan</C>(あなたのツールに
          インストールすると正確に何が変わるか)、<C>check_servers</C>(使用中のサーバーのリスクシグナルと既知の脆弱性)。あなたのマシンには触れません。いつ使うかもエージェントに伝えるので、MCP サーバーを追加・更新するときに先にチェックできます。キーのヘッダーは任意です。
        </Muted>
        <Block label="Claude Code">{SAMPLES.remoteClaude}</Block>
        <Block label="Cursor (~/.cursor/mcp.json) とその他の JSON クライアント">{SAMPLES.remoteJson}</Block>
        <Block label="VS Code (mcp.json)">{SAMPLES.remoteVscode}</Block>
        <Block label="Codex (~/.codex/config.toml、Windows は %USERPROFILE%\.codex\config.toml。キーは DUOM_API_KEY から)">{SAMPLES.remoteCodex}</Block>
        <H3>ローカル MCP サーバー(インストール可能)</H3>
        <Muted>
          <C>{NPX} mcp</C> であなたのマシン上で動きます。ツール: <C>search_catalog</C>、<C>get_item</C>、<C>install_item</C>。<C>install_item</C> は毎回、
          変更内容とリスクシグナルをツール内に表示し、承認を待ちます。ツールが確認できない場合は何もインストールせず、代わりにあなたに渡す CLI コマンドを
          エージェントに返します。取り消しは <C>{NPX} undo</C>。
        </Muted>
        <Muted>
          エージェントがサーバーをその場で起動して使うこともできます。<C>use_server</C> は最初の一回だけ承認を求め(実行するコマンド、読み取るキーの名前、リスクシグナルを表示)、サーバーを起動します。<C>call_tool</C> でそのツールを使い、<C>stop_server</C> で停止します。承認はセッション中有効で、セッションが終わるとすべて停止します。キーはエージェントを経由しません。<C>~/.duom/keys.env</C> に <C>NAME=value</C> の形で書くか、環境変数で設定してください。
        </Muted>
        <Block label="Claude Code">{SAMPLES.localClaude}</Block>
        <Block label="JSON クライアント">{SAMPLES.localJson}</Block>
        <Muted>あとはエージェントに「テストを書くためのスキルを探して、このプロジェクトにインストールして」のように頼んでください。</Muted>
      </Section>

      <Section id="rest" title="REST API">
        <Muted>
          HTTPS 経由の JSON で、読み取り専用です。ベース URL: <C>{SITE}</C>。パス内の名前はスラッシュをそのまま使います。例: <C>/api/v1/items/skill/owner/repo/name</C>。
        </Muted>
        <Table
          head={["エンドポイント", "返すもの"]}
          rows={[
            [<C key="1">GET /api/v1/items</C>, "ランキング順の項目 1 ページ(30 件): 種類、名前、タイトル、説明、リスク概要、人気スコア(0-100)、GitHub スター、週間ダウンロード数。"],
            [<C key="2">GET /api/v1/items/&#123;name&#125;</C>, "項目 1 件: オーナー、リポジトリ、ライセンス、ファイル(スキル)、メンバー(スタック)、根拠付きのリスクシグナル、インストールオプション(MCP)。"],
            [<C key="3">GET /api/v1/install/&#123;name&#125;?client=</C>, "1 つのツールへのインストールで変わる内容。CLI と同じデータです。"],
            [<C key="4">GET /api/v1/servers</C>, <span key="4b">MCP サーバーのみ。パラメーターは <C>/items</C> と同じです。</span>],
            [<C key="5">GET /api/v1/changes?package=npm:&#123;name&#125;&amp;from=&amp;to=</C>, "2つのバージョンのコードの違い: まず確認すること、続いてすべてを、ファイルと行番号付きで返します。省略すると to は最新、from はその直前のバージョンです。新しく読むのは 1 分に 10 件までです。"],
          ]}
        />
        <Table
          head={["パラメーター", "値"]}
          rows={[
            [<C key="a">type</C>, "mcp、skill、stack、rule、all。既定: q があれば all、なければ mcp。"],
            [<C key="b">q</C>, "名前、タイトル、説明から探す語。"],
            [<C key="c">sort</C>, <span key="c2">popular(既定。<a href="#popularity" className="underline">人気スコア</a>順)、updated、new。</span>],
            [<C key="d">cat</C>, "カテゴリー id。例: database、browser、dev、security。"],
            [<C key="e">run</C>, "MCP のみ: npx、uvx、docker、remote。"],
            [<C key="f">all=1</C>, "MCP のみ: ソースリポジトリがない項目やテストのような名前の項目も含めます。"],
            [<C key="g">page</C>, "0、1、2 ... レスポンスの hasMore を確認してください。"],
          ]}
        />
        <Block>{SAMPLES.rest}</Block>
      </Section>

      <Section id="makers" title="作者向け">
        <ul className="list-disc space-y-2 pl-5 text-muted">
          <li>
            <b className="text-fg">MCP サーバー</b>は公式 MCP Registry に公開すると表示されます。サーバーが <C>io.github.&lt;あなたのログイン名&gt;/</C>{" "}
            配下にある場合、その GitHub アカウントでログインすると、サーバーのページでアイコンをアップロードできます(PNG、JPEG、WebP、最大 1 MB)。
          </li>
          <li>
            <b className="text-fg">README バッジ</b>: サーバーのページの「README バッジ」でバッジを押すと、README に貼る Markdown コードが表示されます。ログインは不要です。バッジには
            そのサーバーの現在のリスクシグナルが表示され、シグナルが変わると 1 日以内に反映されます。押すと DuoM のそのサーバーのページが開きます。
          </li>
          <li>
            <b className="text-fg">古いバージョンのお知らせメール</b>は2027年1月3日に始まります。<C>io.github.&lt;あなたのログイン名&gt;/</C> 配下のサーバーで、その GitHub
            アカウントでログインしたことがあれば、レジストリに脆弱なバージョンが載っていて修正版が出ているときに一度送ります。同じバージョンについては、新しい脆弱性が報告されたときだけもう一度送ります。
          </li>
          <li>
            <b className="text-fg">スキル</b>は公開リポジトリのリストから取り込み、毎日再チェックします。フォルダーかリポジトリにオープンライセンス(MIT、
            Apache-2.0、BSD、ISC、MPL-2.0、CC0、CC-BY、Unlicense)があり、SKILL.md に名前と説明がある場合だけ掲載されます。セルフサービス登録は準備中です:
            <Link href="/makers" className="underline">
              作者ウェイトリストに登録
            </Link>
            。
          </li>
          <li>
            あなたのものが掲載されていて削除したい、またはクレジットが間違っている?
            <Link href="/report" className="underline">
              お知らせください
            </Link>
            。
          </li>
          <li>アイコンは DuoM にコピーしてチェックします。DuoM がブラウザで他のサイトから画像を読み込むことはありません。</li>
        </ul>
      </Section>

      <Section id="popularity" title="人気スコア">
        <Muted>
          「人気」順と、各 MCP サーバー・スキルの数値は 0 から 100 のスコアです。各要素は対数スケールなので、ボットや CI に 100 万回取得された
          パッケージが他をすべて埋もれさせることはなく、ダウンロードするパッケージのないリモートサーバーもスター、鮮度、認証でスコアが付きます。
        </Muted>
        <Table
          head={["要素", "点数", "満点の条件"]}
          rows={[
            ["リポジトリの GitHub スター(リポジトリがサーバー自身の GitHub 名前空間に属する場合のみ)", "45 × log10(1 + スター) / 5", "スター 100,000"],
            ["週間ダウンロード: レジストリがこのサーバーに紐づけた npm + PyPI パッケージ", "40 × log10(1 + ダウンロード) / 7", "週 10,000,000 回"],
            ["鮮度: 最終更新からの日数", "10 × (1 − 日数 / 365)", "今日更新、1 年後に 0"],
            ["認証済みドメイン名前空間(com.stripe/…): レジストリが DNS か HTTP でドメインを確認済み", "5", ""],
          ]}
        />
        <Muted>
          ダウンロード数は、パッケージが本当にこのサーバーのものである場合だけ数えます。レジストリがパッケージがサーバーを指していることを確認し、週 1,000
          回を超える npm パッケージについては DuoM が同じ GitHub リポジトリを宣言しているかも確認します。数値は 1 日 1 回、分割して更新されます。スキルは
          リポジトリのスターと鮮度でスコアが付きます。スタックとルールは DuoM 独自のものなのでスコアはありません。
        </Muted>
      </Section>

      <Section id="licenses" title="ライセンスとクレジット">
        <Muted>
          スキルは他の人の作品です。DuoM はオープンライセンスのものだけを掲載し、適用するライセンスを次の順で決めます: スキル自身のフォルダーの LICENSE
          ファイル、次に SKILL.md の <C>license:</C> フィールド、次にリポジトリの LICENSE。商用利用を禁止するライセンスは除外します。
        </Muted>
        <Muted>
          MIT や Apache-2.0 などのライセンスでも、すべてのコピーに著作権表示とライセンス文を添える必要があります。そのため、スキルをインストールすると必ず
          ライセンスファイル(スキルフォルダーにない場合はリポジトリのもの)と、元のリポジトリ・コミット・ライセンスを記した <C>DUOM-SOURCE.txt</C> が
          含まれます。各スキルのページには作者名と元のリポジトリへのリンクを表示します。
        </Muted>
      </Section>

      <Section id="troubleshooting" title="トラブルシューティング">
        <Table
          head={["問題", "対処"]}
          rows={[
            ["サーバーに接続できない", <Link key="e" href="/errors" className="underline">エラー文か設定を貼り付けて原因を調べる</Link>],
            ["ログインページに GitHub ボタンがない", "このサイトでは GitHub ログインが設定されていません。メールアドレスとパスワードを使ってください。"],
            ["has no documented skills folder / rules file", "そのツールにはこの種類の文書化された置き場所がありません。別の --client を選ぶか、手動でファイルをコピーしてください。"],
            ["already configured / already exists / already in that file", <span key="a">すでにインストール済みです。先に <C>{NPX} remove &lt;名前&gt;</C> するか、そのままにしてください。</span>],
            ["The config file is not plain JSON", "設定ファイルにコメントがあります。ページの設定を見て手動で追加してください。"],
            ["No terminal to confirm in", <span key="t">ターミナルで自分でコマンドを実行するか、内容を読んだうえで <C>--yes</C> を付けてください。</span>],
            ["ワンクリックリンクを押しても何も起きない", "ツールがインストールされていないか、古すぎる可能性があります。コマンドか設定を使ってください。"],
            ["429 rate_limited", <span key="r">1 分待つか、<a href="#api-keys" className="underline">API キー</a>を使ってください。</span>],
          ]}
        />
      </Section>

      <Section id="self-hosting" title="セルフホストと開発">
        <Muted>DuoM を自分で運用する場合や DuoM 自体を開発する場合だけ必要です。実行方法、環境変数、管理者の設定はリポジトリの README にあります。</Muted>
      </Section>
    </>
  ),
};
