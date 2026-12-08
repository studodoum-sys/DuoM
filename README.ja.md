# DuoM
<img width="1376" height="768" alt="Gemini_Generated_Image_4ymvgi4ymvgi4ymv (1)" src="https://github.com/user-attachments/assets/e52217ab-09b6-470f-b452-6280ae7244fc" />

[English](README.md) · [한국어](README.ko.md) · **日本語** · [中文](README.zh.md)

[![Website](https://img.shields.io/website?url=https%3A%2F%2Fduom.cloud&label=duom.cloud&style=flat-square)](https://duom.cloud) [![npm](https://img.shields.io/npm/v/%40duom%2Fcli?style=flat-square&logo=npm&label=%40duom%2Fcli)](https://www.npmjs.com/package/@duom/cli) [![npm downloads](https://img.shields.io/npm/dm/%40duom%2Fcli?style=flat-square&label=downloads)](https://www.npmjs.com/package/@duom/cli) [![License: AGPL-3.0](https://img.shields.io/github/license/studodoum-sys/DuoM?style=flat-square)](LICENSE) [![GitHub stars](https://img.shields.io/github/stars/studodoum-sys/DuoM?style=flat-square&logo=github)](https://github.com/studodoum-sys/DuoM/stargazers) [![MCP](https://img.shields.io/badge/MCP-remote%20%2B%20local-8A2BE2?style=flat-square)](https://duom.cloud/docs#agents) [![X](https://img.shields.io/badge/follow-%40official__duom-000000?style=flat-square&logo=x)](https://x.com/official_duom)

**MCP サーバーとエージェントスキルを探し、リスクシグナルを確認して、コマンド 1 行でインストール。AI エージェントに自分で探して使わせることもできます。**

🌐 https://duom.cloud · 📦 [`@duom/cli`](https://www.npmjs.com/package/@duom/cli)

## できること

- 公式 MCP レジストリの約 5 万の MCP サーバーと 500 以上のエージェントスキル(SKILL.md)、スタックとルールテンプレートを**検索**。毎日同期します。
- **インストール前のリスクシグナル**: キーが必要か、リモートのみでコードを確認できないか、スキルに隠れた指示や危険なコマンドがないか。安全の保証ではなく、読むべき場所の目印です。
- **人気スコア**(0〜100): GitHub スター、npm・PyPI ダウンロード数、更新日、ドメイン確認から計算し、内訳も表示します。
- **ワンライナーインストール**: Claude Code、Cursor、Codex、Gemini CLI、VS Code(Copilot)、LM Studio、Grok に対応。書き込む前に再チェックし、設定をバックアップし、元に戻せます。
- **AI が自分でツールを探して使う**: DuoM を一度つなぐと、AI が作業中に必要なサーバーを探し、あなたの承認を得てからその場で起動して使います。各サーバーの API キーは手元のファイルにだけあり、AI には渡りません。
- 日本語、英語、韓国語、中国語に対応。

## クイックスタート

```bash
# アイテムをインストール(名前は DuoM のページに表示されています)
npx @duom/cli add io.github.owner/repo --client claude-code

# 直前のインストールを元に戻す
npx @duom/cli undo

# AI が DuoM で探して使えるようにつなぐ(Claude Code)
claude mcp add duom-local -- npx -y --prefer-online @duom/cli@1 mcp
```

- リモート MCP(検索とインストール手順のみ、読み取り専用): `https://duom.cloud/mcp`
- API キーは任意です。アカウントページで作成して `DUOM_API_KEY` に設定すると、利用上限が上がります。
- ガイド: https://duom.cloud/docs

## ライセンス

[AGPL-3.0](LICENSE)。商用を含め、誰でも使用・改変・共有できます。ただし、改変したものを他の人向けのサービスとして運用する場合は、改変後のソースコードを同じライセンスで公開する必要があります。

## お問い合わせ

studio.mcp.duom@gmail.com · アイテムの問題は、そのページの「報告」からお知らせください。

開発とセルフホストの説明は [English README](README.md#development) にあります。
