<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/images/duom-wordmark-dark.png" />
    <img src="docs/images/duom-wordmark-light.png" alt="DuoM" width="200" />
  </picture>
</p>

<h3 align="center">发现、评估、安装。</h3>

<p align="center">
  在一个地方找到 MCP 服务器、智能体技能、组合和规则。<br />
  安装前查看风险信号,也可以让 AI 智能体自己查找并使用。
</p>

<p align="center">
  <a href="https://duom.cloud/zh"><img src="https://img.shields.io/website?url=https%3A%2F%2Fduom.cloud&label=duom.cloud&style=flat-square" alt="Website" /></a>
  <a href="https://www.npmjs.com/package/@duom/cli"><img src="https://img.shields.io/npm/v/%40duom%2Fcli?style=flat-square&logo=npm&label=%40duom%2Fcli" alt="npm version" /></a>
  <a href="https://www.npmjs.com/package/@duom/cli"><img src="https://img.shields.io/npm/dm/%40duom%2Fcli?style=flat-square&label=downloads" alt="npm downloads" /></a>
  <a href="https://github.com/studodoum-sys/DuoM/stargazers"><img src="https://img.shields.io/github/stars/studodoum-sys/DuoM?style=flat-square&logo=github" alt="GitHub stars" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/github/license/studodoum-sys/DuoM?style=flat-square" alt="License: AGPL-3.0" /></a>
  <a href="https://duom.cloud/zh/docs#agents"><img src="https://img.shields.io/badge/MCP-remote%20%2B%20local-8A2BE2?style=flat-square" alt="MCP: remote + local" /></a>
  <a href="https://mcpservers.org/servers/studodoum-sys/duom"><img src="https://mcpservers.org/badge.svg" alt="Listed on mcpservers.org" height="20" /></a>
  <a href="https://duom.cloud/servers/io.github.studodoum-sys/duom"><img src="https://duom.cloud/badge/io.github.studodoum-sys/duom" alt="DuoM risk signals" height="20" /></a>
  <a href="https://x.com/official_duom"><img src="https://img.shields.io/badge/follow-%40official__duom-000000?style=flat-square&logo=x" alt="Follow on X" /></a>
</p>

<p align="center">
  <a href="README.md">English</a> · <a href="README.ko.md">한국어</a> · <a href="README.ja.md">日本語</a> · <strong>中文</strong>
</p>

<p align="center"><sub>如果 DuoM 对你有帮助,请点个 Star。这能帮助更多人找到它。</sub></p>

<p align="center">
  <img src="docs/images/duom-demo-en.gif" alt="DuoM 演示:搜索、查看风险信号、一条命令安装" width="720" />
</p>

---

## DuoM 是什么?

Claude Code、Cursor、Codex 这样的 AI 编程智能体,装上扩展工具后能做的事会更多。这样的工具有好几万个,其中也有危险的。**DuoM 帮你找到工具、检查工具,并安全地安装。**

**以前的麻烦**
- 工具太多,散落在很多网站上。
- 很难看出哪些有风险。
- 安装时要手动改配置文件。

**DuoM 做什么**
1. **找:** 在一个地方搜索所有工具。
2. **查:** 安装前先显示风险信号。
3. **装:** 一条命令装到正确的位置,并备份原来的文件。

## 10 秒试用

- **不用安装:** 打开 [duom.cloud/zh](https://duom.cloud/zh) 搜索。
- **在终端里**,给 Claude Code 装上 Playwright 浏览器工具:
  ```bash
  npx @duom/cli add io.github.microsoft/playwright-mcp --client claude-code
  ```
- **已经在用服务器?** 用 `npx @duom/cli audit` 检查 AI 工具中 MCP 服务器的风险信号和已知漏洞,不做任何修改。 不想用终端的话,可在 https://duom.cloud/zh/check 打开或粘贴配置。
- **准备更新?** 用 `npx @duom/cli diff tavily-mcp@0.2.9` 查看该版本之后代码的变化:新的连接地址、运行的程序、文件、功能及其说明。也可在 https://duom.cloud/zh/compare 查看。
- **正准备安装?** 在页面给出的命令前加上 `npx @duom/cli check`,例如 `npx @duom/cli check claude mcp add playwright npx @playwright/mcp@latest`。它不会安装任何东西,只告诉你已知漏洞,以及作者是否已停止支持该软件包。
- **只想知道新问题?** 运行一次 `npx @duom/cli watch`。Claude Code 启动时每天检查一次,只在有新问题时提醒。用 `watch off` 关闭。
- **改主意了?** 用 `npx @duom/cli undo` 撤销刚才的安装。

**网站:** https://duom.cloud/zh · **CLI:** [`@duom/cli`](https://www.npmjs.com/package/@duom/cli) · **文档:** https://duom.cloud/zh/docs

## 截图

| MCP 服务器 | 技能 |
| --- | --- |
| ![MCP 服务器](docs/images/zh/mcp.png) | ![技能](docs/images/zh/skills.png) |
| **组合** | **规则** |
| ![组合](docs/images/zh/stacks.png) | ![规则](docs/images/zh/rules.png) |

## 目录里有什么

| 类型 | 是什么 | 装到哪里 |
| --- | --- | --- |
| **MCP 服务器** | 给智能体用的应用。让智能体能使用 GitHub、数据库、浏览器、Slack。 | 工具的 MCP 配置文件 |
| **技能** | 写着做事方法的笔记。任务需要时智能体会读取(有时含脚本)。 | 工具的技能文件夹 |
| **规则** | 写代码时要遵守的约定。智能体每次任务都会读取。 | AGENTS.md、CLAUDE.md 或 GEMINI.md |
| **组合** | 套餐:一类项目需要的服务器、技能和规则打包在一起,例如 Next.js + Supabase。 | 每个成员各自的位置 |

## 功能

### 一个目录
- 来自官方 MCP 注册表的约 5 万个 MCP 服务器,每天同步。
- 来自公开 GitHub 仓库的 500 多个智能体技能,只在许可证允许时导入,并固定在 DuoM 检查过的提交上。
- DuoM 编写的现成组合和规则模板。
- 由产品背后的公司自己发布的服务器带有 **官方** 标记(GitHub、Stripe、Notion、Figma 等)。注册表中没有的官方服务器(如 Slack、Asana、HubSpot、Shopify、Higgsfield、Roblox Studio)根据各公司自己的文档添加。

### 安装前的风险信号
DuoM 检查的内容包括:
- 版本未固定,每次运行可能安装不同的代码。
- 写在配置里的密钥、未加密的 HTTP 连接、能访问整台机器的 Docker。
- 可能把他人写的文字(邮件、聊天、网页)交给智能体的服务器;如果还能发送、删除或付款,标记会更高。
- 技能中的隐藏字符和注释、把机密发送出去的指令、下载并运行的代码。

**风险信号是提示,不是安全保证。** npm、PyPI、mcpb 服务器会读取包代码;Docker 镜像、二进制文件和远程服务器显示"无法查看代码"。

### 人气分 (0–100)
综合 GitHub 星标、npm 和 PyPI 下载量、更新时间和域名验证计算,每一项都显示明细。

### 一条命令安装
```bash
npx @duom/cli add io.github.owner/repo --client cursor
npx @duom/cli undo
```
CLI 会再次检查风险信号,备份它修改的每个文件,`remove` 只会删除它自己添加的内容。

### 检查拉取请求 (GitHub Action)
当拉取请求修改仓库中的 MCP 配置文件时,DuoM Check 会读取这些文件,在对应的行上标出风险信号、固定版本的已知漏洞和明文写入的密钥,出现高风险信号时检查失败。不需要账号或令牌。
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
每周会重新检查同样的文件,所以固定版本之后才公开的漏洞也会让检查失败,GitHub 会发邮件通知你。要更改失败标准,请添加 `with: { fail-on: medium }`;设为 `never` 则只报告。只会向 DuoM 发送包名、固定的版本和服务器地址。无法连接 DuoM 时会给出警告,不会因为未能查询的服务器而失败。

### 面向 AI 智能体
通过 MCP 连接 DuoM 后,智能体可以搜索目录、读取条目的风险信号、经你批准后安装,并启动已批准的 MCP 服务器来调用其工具。服务器的 API 密钥只保存在本机的密钥文件中,不会经过智能体。

### 四种语言
中文、English、한국어 和 日本語(`/zh`、`/ko`、`/ja`),描述为机器翻译。

## 工作方式

```mermaid
flowchart LR
    A[搜索] --> B[查看风险信号]
    B --> C[选择你的工具]
    C --> D[批准]
    D --> E[安装并备份]
    E --> F[在智能体中使用]
```

## 快速开始

**安装一个条目**(MCP 服务器、技能、规则或组合),在项目文件夹中运行:
```bash
npx @duom/cli add stack/nextjs-supabase --client claude-code
```

**添加插件**(Claude Code 或 Codex,无需账户或密钥),然后问智能体“这个项目的 MCP 服务器安全吗？”或“帮我找一个 PostgreSQL 的 MCP 服务器”:
```bash
# Claude Code
claude plugin marketplace add studodoum-sys/DuoM
claude plugin install duom@duom

# Codex
codex plugin marketplace add studodoum-sys/DuoM
codex plugin add duom@duom
```

**把 DuoM 连接到智能体(本地 MCP)**,让它自己查找、安装和使用工具:
```bash
claude mcp add duom-local -- npx -y --prefer-online @duom/cli@1.4 mcp
```
没有 API 密钥时,智能体只能看到 MCP 服务器;用 `-e DUOM_API_KEY=duom_live_...` 添加免费的 [API 密钥](https://duom.cloud/zh/account/keys)后,它也能查找并使用技能、组合和规则。每次安装和每次启动服务器都会请求你的批准。若想对没有高风险信号的条目跳过确认,添加 `-e DUOM_AUTO_APPROVE=1`。

**远程 MCP(只读):** `https://duom.cloud/mcp`,工具为 `search_catalog`、`get_item`、`get_install_plan` 和 `check_servers`。[API 密钥](https://duom.cloud/zh/account/keys)可选,使用后速率上限从每分钟 30 次提高到 300 次。

<details>
<summary>支持的工具</summary>

| 工具 | `--client` |
| --- | --- |
| Claude Code | `claude-code` |
| Cursor | `cursor` |
| Codex | `codex` |
| Gemini CLI | `gemini` |
| VS Code (Copilot) | `vscode` |
| LM Studio | `lmstudio` |
| Grok | `grok` |

技能和规则只装到各工具官方读取的位置;所有路径见[文档](https://duom.cloud/zh/docs)。
</details>

**Glama 上也有:** 安装前可以浏览 DuoM 的工具、查看质量分,并在 MCP Inspector 中在线试用。

<a href="https://glama.ai/mcp/servers/studodoum-sys/DuoM"><img width="380" height="200" src="https://glama.ai/mcp/servers/studodoum-sys/DuoM/badge" alt="DuoM MCP server on Glama" /></a>

## 安全

安装第三方工具有风险。DuoM 会在安装前把风险展示出来,但是:
- 没有信号不代表安全,第三方代码在检查后也可能改变。
- 远程服务器运行在作者的机器上,无法检查其代码。
- 批准前,请阅读条目需要的权限、命令和密钥。

发现某个条目有问题?请在它的页面上使用 **举报**。

---

## 开发

想自己运行 DuoM 或修改代码,请看 [CONTRIBUTING.md](CONTRIBUTING.md)(英文)。

## 参与贡献

欢迎报告问题和提出建议:提交 issue,或发邮件到 [studio.mcp.duom@gmail.com](mailto:studio.mcp.duom@gmail.com)。

## 许可证

[AGPL-3.0](LICENSE)。你可以使用、修改和分享 DuoM,包括商业用途。如果你把修改后的版本作为服务提供给他人,必须以同样的许可证公开其源代码。

---

<p align="center">
  <strong>DuoM — 发现、评估、安装。</strong><br />
  <a href="https://duom.cloud/zh">网站</a> · <a href="https://duom.cloud/zh/docs">文档</a> · <a href="https://www.npmjs.com/package/@duom/cli">npm</a> · <a href="https://x.com/official_duom">X</a>
</p>
