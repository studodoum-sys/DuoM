<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/duom-wordmark-dark.png" />
    <img src="docs/images/duom-wordmark-light.png" alt="DuoM" width="200" />
  </picture>
</p>

<h3 align="center">探して、確かめて、インストール。</h3>

<p align="center">
  MCP サーバー、エージェントスキル、スタック、ルールを一か所で探せます。<br />
  インストール前にリスクシグナルを確認でき、AI エージェントに自分で探して使わせることもできます。
</p>

<p align="center">
  <a href="https://duom.cloud/ja"><img src="https://img.shields.io/website?url=https%3A%2F%2Fduom.cloud&label=duom.cloud&style=flat-square" alt="Website" /></a>
  <a href="https://www.npmjs.com/package/@duom/cli"><img src="https://img.shields.io/npm/v/%40duom%2Fcli?style=flat-square&logo=npm&label=%40duom%2Fcli" alt="npm version" /></a>
  <a href="https://www.npmjs.com/package/@duom/cli"><img src="https://img.shields.io/npm/dm/%40duom%2Fcli?style=flat-square&label=downloads" alt="npm downloads" /></a>
  <a href="https://github.com/studodoum-sys/DuoM/stargazers"><img src="https://img.shields.io/github/stars/studodoum-sys/DuoM?style=flat-square&logo=github" alt="GitHub stars" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/studodoum-sys/DuoM?style=flat-square" alt="License: AGPL-3.0" /></a>
  <a href="https://duom.cloud/ja/docs#agents"><img src="https://img.shields.io/badge/MCP-remote%20%2B%20local-8A2BE2?style=flat-square" alt="MCP: remote + local" /></a>
  <a href="https://mcpservers.org/servers/studodoum-sys/duom"><img src="https://mcpservers.org/badge.svg" alt="Listed on mcpservers.org" height="20" /></a>
  <a href="https://duom.cloud/servers/io.github.studodoum-sys/duom"><img src="https://duom.cloud/badge/io.github.studodoum-sys/duom" alt="DuoM risk signals" height="20" /></a>
  <a href="https://x.com/official_duom"><img src="https://img.shields.io/badge/follow-%40official__duom-000000?style=flat-square&logo=x" alt="Follow on X" /></a>
</p>

<p align="center">
  <a href="README.md">English</a> · <a href="README.ko.md">한국어</a> · <strong>日本語</strong> · <a href="README.zh.md">中文</a>
</p>

<p align="center"><sub>DuoM が役に立ったら Star をお願いします。ほかの人が DuoM を見つけやすくなります。</sub></p>

<p align="center">
  <img src="docs/images/duom-demo-en.gif" alt="DuoM デモ: 検索、リスクシグナルの確認、コマンド 1 行でインストール" width="720" />
</p>

---

## DuoM とは?

Claude Code、Cursor、Codex などの AI コーディングエージェントは、追加ツールを入れるとできることが増えます。こうしたツールは数万個もあり、中には危険なものもあります。**DuoM は、ツールを探し、確かめ、安全にインストールするのを手伝います。**

**こんなことが不便でした**
- ツールが多すぎて、いろいろなサイトに散らばっています。
- どれが危険なのか分かりにくいです。
- インストールするには設定ファイルを手で書き換える必要があります。

**DuoM がすること**
1. **探す:** すべてのツールを一か所で検索できます。
2. **確かめる:** インストール前にリスクシグナルを表示します。
3. **入れる:** コマンド 1 行で正しい場所に入れ、元のファイルはバックアップします。

## 10 秒で試す

- **インストール不要:** [duom.cloud/ja](https://duom.cloud/ja) で検索してみてください。
- **ターミナルで**、Claude Code に Playwright ブラウザツールを入れてみましょう。
  ```bash
  npx @duom/cli add io.github.microsoft/playwright-mcp --client claude-code
  ```
- **既に使っているサーバーがあるなら** `npx @duom/cli audit` で AI ツールにある MCP サーバーのリスクシグナルと既知の脆弱性を確認できます。何も変更しません。 ターミナルを使わない場合は、https://duom.cloud/ja/check で設定ファイルを開くか貼り付けてください。
- **更新する前に** `npx @duom/cli diff tavily-mcp@0.2.9` で、そのバージョン以降にコードで変わった点を確認できます。新しい接続先、実行するプログラム、ファイル、機能とその説明を表示します。https://duom.cloud/ja/compare でも見られます。
- **これからインストールするなら** ページにあるコマンドの前に `npx @duom/cli check` を付けてください。例: `npx @duom/cli check claude mcp add playwright npx @playwright/mcp@latest`。何もインストールせず、既知の脆弱性と、作者がサポートを終えたパッケージかどうかを伝えます。
- **新しい問題だけ知りたいなら** `npx @duom/cli watch` を一度実行してください。Claude Code の起動時に 1 日 1 回確認し、新しい問題があるときだけ知らせます。`watch off` で止められます。
- **やめたくなったら** `npx @duom/cli undo` で直前のインストールを取り消せます。

**サイト:** https://duom.cloud/ja · **CLI:** [`@duom/cli`](https://www.npmjs.com/package/@duom/cli) · **ドキュメント:** https://duom.cloud/ja/docs

## スクリーンショット

| MCP サーバー | スキル |
| --- | --- |
| ![MCP サーバー](docs/images/ja/mcp.png) | ![スキル](docs/images/ja/skills.png) |
| **スタック** | **ルール** |
| ![スタック](docs/images/ja/stacks.png) | ![ルール](docs/images/ja/rules.png) |

## カタログの中身

| 種類 | 内容 | インストール先 |
| --- | --- | --- |
| **MCP サーバー** | エージェント用のアプリです。エージェントが GitHub、データベース、ブラウザ、Slack を使えるようにします。 | ツールの MCP 設定ファイル |
| **スキル** | 仕事のやり方を書いたメモです。タスクに必要なときにエージェントが読みます(スクリプトを含むことも)。 | ツールのスキルフォルダ |
| **ルール** | コードを書くときの約束です。エージェントが毎回のタスクで読みます。 | AGENTS.md、CLAUDE.md、GEMINI.md |
| **スタック** | セットメニューです。1 種類のプロジェクトに必要なサーバー、スキル、ルールをまとめました。例: Next.js + Supabase | 各メンバーがそれぞれの場所に |

## 機能

### ひとつのカタログ
- 公式 MCP レジストリの約 5 万の MCP サーバーを毎日同期。
- 公開 GitHub リポジトリの 500 以上のエージェントスキル。ライセンスが許す場合だけ取り込み、DuoM が確認したコミットに固定します。
- DuoM が作ったスタックとルールのテンプレート。
- 製品を作った会社自身のサーバーには **公式** マーク(GitHub、Stripe、Notion、Figma など)。レジストリにない公式サーバー(Slack、Asana、HubSpot、Shopify、Higgsfield、Roblox Studio など)は各社のドキュメントから追加しています。

### インストール前のリスクシグナル
DuoM が確認するものの一部:
- バージョンが固定されておらず、実行のたびに別のコードが入る可能性。
- 設定に書かれた秘密鍵、暗号化されていない HTTP 接続、マシン全体にアクセスできる Docker。
- 他人が書いた文章(メール、チャット、ウェブページ)をエージェントに渡しうるサーバー。送信・削除・支払いもできる場合はより高く表示します。
- スキル内の隠し文字やコメント、秘密を外部に送る指示、コードをダウンロードして実行する箇所。

**リスクシグナルは目安であり、安全の保証ではありません。** npm、PyPI、mcpb のサーバーはパッケージのコードまで読みます。Docker イメージ、バイナリ、リモートサーバーは「コード確認不可」と表示します。

### 人気スコア (0〜100)
GitHub スター、npm・PyPI ダウンロード数、更新の新しさ、ドメイン確認から計算し、内訳を各アイテムに表示します。

### コマンド 1 行でインストール
```bash
npx @duom/cli add io.github.owner/repo --client cursor
npx @duom/cli undo
```
CLI はリスクシグナルをもう一度確認し、変更するファイルをすべてバックアップします。`remove` は自分が追加したものだけを取り除きます。

### プルリクエストのチェック (GitHub Action)
DuoM Check は、プルリクエストがリポジトリの MCP 設定ファイルを変更したときに、そのファイルを読みます。リスクシグナル、固定されたバージョンの既知の脆弱性、平文で書かれたキーを該当する行に表示し、高いリスクシグナルがあれば失敗にします。アカウントもトークンも不要です。
```yaml
# .github/workflows/duom-check.yml
name: DuoM Check
on:
  pull_request:
    paths:
      - "**/.mcp.json"
      - "**/.cursor/mcp.json"
      - "**/.vscode/mcp.json"
      - "**/.gemini/settings.json"
      - "**/.codex/config.toml"
  schedule:
    - cron: "0 0 * * 1" # every Monday: also catches advisories published after the config last changed
permissions:
  contents: read
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: studodoum-sys/DuoM@v1
```
毎週一度、同じファイルを再チェックします。バージョンを固定した後に公開された脆弱性も検出し、失敗すると GitHub がメールで知らせます。失敗の基準を変えるには `with: { fail-on: medium }` を追加します。`never` にすると報告だけになります。DuoM に送るのはパッケージ名、固定されたバージョン、サーバーのアドレスだけです。DuoM に接続できないときは警告を出し、調べられなかったサーバーを理由に失敗にはしません。

### AI エージェント向け
DuoM を MCP でつなぐと、エージェントがカタログを検索し、アイテムのリスクシグナルを読み、あなたの承認を得てインストールし、承認済みの MCP サーバーを起動してそのツールを呼び出せます。サーバーの API キーは手元のキーファイルにだけあり、エージェントを通りません。

### 4 言語
日本語、English、한국어、中文(`/ja`、`/ko`、`/zh`)。説明文は機械翻訳です。

## しくみ

```mermaid
flowchart LR
    A[検索] --> B[リスクシグナルを確認]
    B --> C[ツールを選ぶ]
    C --> D[承認]
    D --> E[インストールとバックアップ]
    E --> F[エージェントで使う]
```

## クイックスタート

**アイテムをインストール**(MCP サーバー、スキル、ルール、スタック)。プロジェクトフォルダで実行します:
```bash
npx @duom/cli add stack/nextjs-supabase --client claude-code
```

**プラグインを追加する**(Claude Code、Codex。アカウントもキーも不要)。追加したら、エージェントに「このプロジェクトの MCP サーバーは安全？」や「PostgreSQL 用の MCP サーバーを探して」と聞いてください:
```bash
# Claude Code
claude plugin marketplace add studodoum-sys/DuoM
claude plugin install duom@duom

# Codex
codex plugin marketplace add studodoum-sys/DuoM
codex plugin add duom@duom
```

**DuoM をエージェントにつなぐ(ローカル MCP)**。エージェントが自分でツールを探し、インストールし、使えるようになります:
```bash
claude mcp add duom-local -- npx -y --prefer-online @duom/cli@1.4 mcp
```
API キーがない場合、エージェントが見られるのは MCP サーバーだけです。無料の [API キー](https://duom.cloud/ja/account/keys)を `-e DUOM_API_KEY=duom_live_...` で渡すと、スキル、スタック、ルールも探して使えます。インストールとサーバー起動のたびに承認を求めます。高いリスクシグナルのないアイテムで確認を省くには `-e DUOM_AUTO_APPROVE=1` を追加します。

**リモート MCP(読み取り専用):** `https://duom.cloud/mcp`。ツールは `search_catalog`、`get_item`、`get_install_plan`、`check_servers` です。[API キー](https://duom.cloud/ja/account/keys)は任意で、使うと上限が毎分 30 回から 300 回に上がります。

<details>
<summary>対応ツール</summary>

| ツール | `--client` |
| --- | --- |
| Claude Code | `claude-code` |
| Cursor | `cursor` |
| Codex | `codex` |
| Gemini CLI | `gemini` |
| VS Code (Copilot) | `vscode` |
| LM Studio | `lmstudio` |
| Grok | `grok` |

スキルとルールは、各ツールが公式に読み込む場所にだけ入れます。すべてのパスは[ドキュメント](https://duom.cloud/ja/docs)にあります。
</details>

**Glama にもあります:** インストール前に DuoM のツール一覧と品質スコアを確認し、MCP Inspector でオンラインで試せます。

<a href="https://glama.ai/mcp/servers/studodoum-sys/DuoM"><img width="380" height="200" src="https://glama.ai/mcp/servers/studodoum-sys/DuoM/badge" alt="DuoM MCP server on Glama" /></a>

## セキュリティ

他者が作ったツールのインストールにはリスクがあります。DuoM はそれをインストール前に見えるようにしますが:
- シグナルがないことは安全を意味しません。確認後にコードが変わることもあります。
- リモートサーバーは作者のマシンで動くため、コードを確認できません。
- 承認する前に、アイテムが必要とする権限、コマンド、キーを読んでください。

アイテムに問題を見つけたら、そのページの **報告** を使ってください。

---

## 開発

DuoM を自分で動かしたり、コードを変更したりしたい場合は [CONTRIBUTING.md](CONTRIBUTING.md)(英語)をご覧ください。

## コントリビュート

バグ報告や提案を歓迎します。issue を開くか、[studio.mcp.duom@gmail.com](mailto:studio.mcp.duom@gmail.com) にメールしてください。

## ライセンス

[AGPL-3.0](LICENSE)。商用を含め、DuoM を使い、変更し、共有できます。変更版を他の人向けのサービスとして運用する場合は、そのソースも同じライセンスで公開する必要があります。

---

<p align="center">
  <strong>DuoM — 探して、確かめて、インストール。</strong><br />
  <a href="https://duom.cloud/ja">サイト</a> · <a href="https://duom.cloud/ja/docs">ドキュメント</a> · <a href="https://www.npmjs.com/package/@duom/cli">npm</a> · <a href="https://x.com/official_duom">X</a>
</p>
